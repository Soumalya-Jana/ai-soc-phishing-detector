import logging
import requests
from ..config import settings

logger = logging.getLogger(__name__)

def check_url_safe_browsing(url: str) -> dict:
    """
    Check if a URL is flagged by Google Safe Browsing Lookup API (v4).
    Returns threat details if matches exist, else empty or mock.
    """
    api_key = settings.SAFE_BROWSING_API_KEY
    if not api_key:
        logger.warning("SAFE_BROWSING_API_KEY is not configured. Returning mock/default response.")
        # Mock checks for testing
        lower_url = url.lower()
        if "phish" in lower_url or "malware" in lower_url or "scam" in lower_url:
            return {
                "flagged": True,
                "threat_type": "SOCIAL_ENGINEERING",
                "platform": "ANY_PLATFORM",
                "details": "Mock: Flagged as Phishing/Social Engineering"
            }
        return {"flagged": False, "threat_type": None, "details": "Mock: Domain clean"}

    api_url = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"
    
    payload = {
        "client": {
            "clientId": "cybersec-phishing-detector",
            "clientVersion": "1.0.0"
        },
        "threatInfo": {
            "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [
                {"url": url}
            ]
        }
    }

    try:
        response = requests.post(api_url, json=payload, timeout=5)
        if response.status_code == 200:
            result = response.json()
            matches = result.get("matches", [])
            if matches:
                # Target matched standard threat list
                match = matches[0]
                return {
                    "flagged": True,
                    "threat_type": match.get("threatType"),
                    "platform": match.get("platformType"),
                    "details": f"Flagged threat type: {match.get('threatType')}"
                }
            return {"flagged": False, "threat_type": None, "details": "Domain clean"}
        else:
            logger.error(f"Google Safe Browsing API returned status code {response.status_code}")
            return {"flagged": False, "error": f"API Error: {response.status_code}"}
            
    except requests.RequestException as e:
        logger.error(f"Error connecting to Google Safe Browsing API: {e}")
        return {"flagged": False, "error": str(e)}
