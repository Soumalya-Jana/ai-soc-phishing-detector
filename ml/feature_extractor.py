import math
import re
from urllib.parse import urlparse
from collections import Counter
import pandas as pd

# List of common URL shortening domains
SHORTENING_DOMAINS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "rebrand.ly", "is.gd", 
    "buff.ly", "adf.ly", "bit.do", "ow.ly", "w.wiki", "tiny.cc", "shorte.st"
}

# List of suspicious keywords commonly used in phishing campaigns
SUSPICIOUS_KEYWORDS = {
    "login", "secure", "bank", "update", "paypal", "signin", "verify", 
    "account", "free", "bonus", "gift", "support", "ebay", "amazon", 
    "netflix", "confirm", "recovery", "webscr", "billing", "online"
}

def calculate_entropy(text: str) -> float:
    """Calculate the Shannon entropy of a string to detect randomized/obfuscated parts."""
    if not text:
        return 0.0
    probabilities = [count / len(text) for count in Counter(text).values()]
    return -sum(p * math.log2(p) for p in probabilities)

def count_subdomains(hostname: str) -> int:
    """Count the number of subdomains in the hostname."""
    if not hostname:
        return 0
    # Strip potential IP addresses
    if re.match(r"^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$", hostname):
        return 0
    parts = hostname.split(".")
    # E.g. "www.example.com" -> ["www", "example", "com"] -> 3 parts
    # Normally we subtract main domain and TLD (e.g. "example.com" has 2 parts, subdomain count = 0)
    # For domains like "example.co.uk" (3 parts, subdomain count = 0), a simple heuristic is:
    if len(parts) <= 2:
        return 0
    if parts[-2] in {"co", "com", "org", "gov", "edu", "net"} and len(parts) <= 3:
        return 0
    return len(parts) - 2

def has_ip_address(hostname: str) -> int:
    """Check if the hostname is an IP address instead of a domain name."""
    if not hostname:
        return 0
    # IPv4 check
    if re.match(r"^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$", hostname):
        return 1
    # IPv6 check
    if ":" in hostname:
        return 1
    return 0

def has_shortener(hostname: str) -> int:
    """Check if the domain is a known URL shortener."""
    if not hostname:
        return 0
    # Remove www. if present
    domain = hostname.lower()
    if domain.startswith("www."):
        domain = domain[4:]
    return 1 if domain in SHORTENING_DOMAINS else 0

def count_suspicious_keywords(url: str) -> int:
    """Count occurrence of common phishing keywords in the URL path/query/hostname."""
    url_lower = url.lower()
    count = 0
    for keyword in SUSPICIOUS_KEYWORDS:
        if keyword in url_lower:
            count += 1
    return count

def extract_url_features(url: str) -> dict:
    """
    Extract a dictionary of numerical and categorical features from a URL
    for feeding into the Machine Learning classifier.
    """
    try:
        parsed = urlparse(url)
        # Handle scheme-less URLs (e.g. "google.com")
        if not parsed.scheme:
            parsed = urlparse("http://" + url)
    except Exception:
        # Fallback if URL parsing totally fails
        return {
            "url_length": len(url),
            "entropy": calculate_entropy(url),
            "dot_count": url.count("."),
            "hyphen_count": url.count("-"),
            "delim_count": url.count("?") + url.count("=") + url.count("&") + url.count("@"),
            "subdomain_count": 0,
            "has_ip": 0,
            "has_shortener": 0,
            "keyword_count": 0,
            "is_https": 0
        }
    
    hostname = parsed.netloc or ""
    path = parsed.path or ""
    query = parsed.query or ""
    
    # Feature calculations
    url_length = len(url)
    entropy = calculate_entropy(url)
    dot_count = url.count(".")
    hyphen_count = url.count("-")
    # Delimiters frequently used to mask URLs or pass query strings in phishing
    delim_count = url.count("?") + url.count("=") + url.count("&") + url.count("@")
    
    subdomain_count = count_subdomains(hostname)
    has_ip = has_ip_address(hostname)
    shortener = has_shortener(hostname)
    keyword_count = count_suspicious_keywords(url)
    is_https = 1 if parsed.scheme.lower() == "https" else 0
    
    return {
        "url_length": url_length,
        "entropy": entropy,
        "dot_count": dot_count,
        "hyphen_count": hyphen_count,
        "delim_count": delim_count,
        "subdomain_count": subdomain_count,
        "has_ip": has_ip,
        "has_shortener": shortener,
        "keyword_count": keyword_count,
        "is_https": is_https
    }

def get_feature_names() -> list:
    """Return the names of the features in the exact order required by the model."""
    return [
        "url_length", "entropy", "dot_count", "hyphen_count", "delim_count",
        "subdomain_count", "has_ip", "has_shortener", "keyword_count", "is_https"
    ]

def url_to_feature_vector(url: str) -> list:
    """Convert URL to a flat feature vector list in the correct order."""
    features = extract_url_features(url)
    names = get_feature_names()
    return [features[name] for name in names]

def extract_url_heuristics(url: str) -> list:
    """
    Analyze URL for security warning flags and return a list of readable reasons.
    This provides transparency for the extension pop-up and dashboard.
    """
    reasons = []
    features = extract_url_features(url)
    parsed = urlparse(url)
    if not parsed.scheme and not url.startswith("http"):
        parsed = urlparse("http://" + url)
        
    # Heuristics warnings
    if features["is_https"] == 0:
        reasons.append("Unencrypted connection (No HTTPS detected)")
        
    if features["url_length"] > 75:
        reasons.append(f"Unusually long URL ({features['url_length']} characters), typical of obfuscation attempts")
        
    if features["entropy"] > 4.5:
        reasons.append(f"High randomness/entropy ({features['entropy']:.2f}), suggesting auto-generated domain names or token spoofing")
        
    if features["has_ip"] == 1:
        reasons.append("URL contains raw IP address as hostname instead of a verified domain name")
        
    if features["has_shortener"] == 1:
        reasons.append("URL uses a shortening service to hide the final destination")
        
    if features["subdomain_count"] >= 3:
        reasons.append(f"Excessive subdomains ({features['subdomain_count']}), often used in domain spoofing (e.g. bank.secure.com.signin-verification.net)")
        
    if features["keyword_count"] > 0:
        # Find which keywords were triggered
        triggered = [kw for kw in SUSPICIOUS_KEYWORDS if kw in url.lower()]
        reasons.append(f"Contains high-risk brand or security terms: {', '.join(triggered)}")
        
    if "@" in url:
        reasons.append("Contains '@' character, which browser parsers can use to ignore the preceding domain and redirect to a target after the '@'")
        
    return reasons
