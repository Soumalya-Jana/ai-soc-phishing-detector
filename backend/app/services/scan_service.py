import os
import re
import joblib
import logging
from typing import Tuple, List, Dict
from sqlalchemy.orm import Session

# Local imports
from ..models import FlaggedURL
from ml.feature_extractor import url_to_feature_vector, extract_url_heuristics
from .vt_service import check_url_virustotal
from .gsb_service import check_url_safe_browsing

logger = logging.getLogger(__name__)

# Paths to ML models
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
URL_MODEL_PATH = os.path.join(BASE_DIR, "ml", "models", "url_model.pkl")
NLP_MODEL_PATH = os.path.join(BASE_DIR, "ml", "models", "nlp_model.pkl")

# Globally cached models
_url_model = None
_nlp_model = None

def load_url_model():
    global _url_model
    if _url_model is None:
        if os.path.exists(URL_MODEL_PATH):
            try:
                _url_model = joblib.load(URL_MODEL_PATH)
                logger.info("[+] URL phishing ML model loaded successfully.")
            except Exception as e:
                logger.error(f"[-] Error loading URL model: {e}")
        else:
            logger.warning(f"[-] URL model not found at {URL_MODEL_PATH}. Falling back to heuristics.")
    return _url_model

def load_nlp_model():
    global _nlp_model
    if _nlp_model is None:
        if os.path.exists(NLP_MODEL_PATH):
            try:
                _nlp_model = joblib.load(NLP_MODEL_PATH)
                logger.info("[+] NLP scam ML model loaded successfully.")
            except Exception as e:
                logger.error(f"[-] Error loading NLP model: {e}")
        else:
            logger.warning(f"[-] NLP model not found at {NLP_MODEL_PATH}. Falling back to heuristics.")
    return _nlp_model


# ==========================================
# 1. URL SCAN ENGINE
# ==========================================
def scan_url(url: str, db: Session) -> Dict:
    """
    Perform a complete multi-layered security scan on a URL.
    Layers:
    1. Database Blacklist check (fastest)
    2. ML Classifier model prediction
    3. Structural & Lexical Heuristics (for transparency / reasons)
    4. Threat Intelligence APIs (VirusTotal & Google Safe Browsing)
    """
    reasons = []
    
    # Layer 1: Check Database Blacklist
    blacklist_match = db.query(FlaggedURL).filter(FlaggedURL.url == url).first()
    if blacklist_match:
        return {
            "url": url,
            "result": "PHISHING",
            "score": 100.0,
            "reasons": [f"Blacklisted Threat Intel: {blacklist_match.reason}"],
            "details": {
                "blacklist_match": True,
                "ml_score": 100.0,
                "heuristics": ["Domain exists in active local threat blacklist"],
                "virustotal": {"scanned": False, "status": "blacklisted"},
                "safebrowsing": {"flagged": True, "details": "Blacklisted locally"}
            }
        }
        
    # Layer 2: Extract Heuristics (reasons for the UI)
    heuristics_reasons = extract_url_heuristics(url)
    reasons.extend(heuristics_reasons)
    
    # Layer 3: ML Model Prediction
    model = load_url_model()
    ml_score = 0.0
    
    if model:
        try:
            import pandas as pd
            from ml.feature_extractor import get_feature_names
            vec = [url_to_feature_vector(url)]
            df_vec = pd.DataFrame(vec, columns=get_feature_names())
            # Get probability of being Phishing (index 1)
            proba = model.predict_proba(df_vec)[0][1]
            ml_score = float(proba * 100.0)
        except Exception as e:
            logger.error(f"Error running URL model inference: {e}")
            model = None # Force fallback to heuristics
            
    if not model:
        # Fallback Heuristics Scoring
        # Each triggered heuristic adds 20 points, capped at 90 unless flagged by APIs
        ml_score = min(90.0, len(heuristics_reasons) * 20.0)
        if ml_score > 0:
            reasons.append("Scored via fallback heuristic rules (ML engine offline)")
            
    # Layer 4: External Threat Intel
    vt_result = check_url_virustotal(url)
    gsb_result = check_url_safe_browsing(url)
    
    # Adjust score and result based on external APIs
    external_flagged = False
    if vt_result.get("positives", 0) >= 2:
        reasons.append(f"VirusTotal threat reputation check flagged this domain ({vt_result['positives']} scanners)")
        external_flagged = True
        
    if gsb_result.get("flagged", False):
        reasons.append(f"Google Safe Browsing flagged this URL as: {gsb_result['threat_type']}")
        external_flagged = True
        
    # Compute combined risk score
    # If external sources flag it, elevate score to a high threshold
    final_score = ml_score
    if external_flagged:
        final_score = max(final_score, 95.0)
    elif len(heuristics_reasons) >= 3:
        final_score = max(final_score, 75.0) # High lexical violations trigger phishing warning
        
    # Classify outcome
    if final_score >= 75.0:
        result = "PHISHING"
    elif final_score >= 40.0:
        result = "SUSPICIOUS"
    else:
        result = "SAFE"
        
    # If safe, clear reasons or keep a clean message
    if result == "SAFE" and not reasons:
        reasons = ["No suspicious indicators detected during real-time scan."]
        
    return {
        "url": url,
        "result": result,
        "score": round(final_score, 1),
        "reasons": reasons,
        "details": {
            "blacklist_match": False,
            "ml_score": round(ml_score, 1),
            "heuristics": heuristics_reasons,
            "virustotal": vt_result,
            "safebrowsing": gsb_result
        }
    }


# ==========================================
# 2. MESSAGE SCAN ENGINE (NLP SCAM)
# ==========================================
def scan_message(text: str) -> Dict:
    """
    Scan message text (SMS, WhatsApp, Email) for social engineering scams.
    Layers:
    1. ML TF-IDF Classifier Pipeline
    2. Fallback Regex Heuristic Scanner
    """
    model = load_nlp_model()
    scam_score = 0.0
    flags = []
    
    # Run heuristics anyway to identify specific risk markers (urgency, credential request, link presence)
    text_lower = text.lower()
    
    # Check for urgency language
    urgency_words = ["urgent", "verify now", "immediately", "frozen", "suspend", "action required", "block", "limited time"]
    matched_urgency = [w for w in urgency_words if w in text_lower]
    if matched_urgency:
        flags.append(f"Urgency/coercive language indicators detected: {', '.join(matched_urgency)}")
        
    # Check for financial/credential theft signals
    financial_words = ["credit card", "bank account", "refund", "routing number", "gift card", "wire transfer", "ssn", "social security", "pin", "password"]
    matched_financial = [w for w in financial_words if w in text_lower]
    if matched_financial:
        flags.append(f"Sensitive financial/identity requests: {', '.join(matched_financial)}")
        
    # Check for links/URLs
    url_pattern = re.compile(r"https?://\S+|www\.\S+")
    if url_pattern.search(text):
        flags.append("Message contains web links (often used to direct victims to phishing sites)")
        
    # Check for suspicious greetings / lottery claims
    win_words = ["congratulations", "won", "lottery", "cash prize", "claim reward", "free money", "winner"]
    matched_win = [w for w in win_words if w in text_lower]
    if matched_win:
        flags.append(f"Promises of prize/rewards: {', '.join(matched_win)}")
        
    # Run ML Model
    if model:
        try:
            # Predict probability of Scam (index 1)
            proba = model.predict_proba([text])[0][1]
            scam_score = float(proba * 100.0)
        except Exception as e:
            logger.error(f"Error running NLP model inference: {e}")
            model = None # Force fallback
            
    if not model:
        # Fallback scoring: base 10 + 25 points per triggered flag, capped at 95
        scam_score = min(95.0, 10.0 + len(flags) * 25.0)
        if scam_score > 10.0:
            flags.append("Scored using NLP heuristics rules (ML text engine offline)")
            
    # Classify outcome
    if scam_score >= 70.0:
        result = "SCAM"
    elif scam_score >= 35.0:
        result = "SUSPICIOUS"
    else:
        result = "SAFE"
        
    if result == "SAFE" and not flags:
        flags = ["No scam or phishing markers identified in text content."]
        
    return {
        "text_length": len(text),
        "result": result,
        "score": round(scam_score, 1),
        "reasons": flags,
        "details": {
            "ml_score": round(scam_score, 1),
            "flag_count": len(flags)
        }
    }
