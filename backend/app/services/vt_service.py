import base64
import logging
import requests
from ..config import settings

logger = logging.getLogger(__name__)

def encode_url_for_vt(url: str) -> str:
    """Encode URL in URL-safe base64 without padding as required by VirusTotal V3 API."""
    return base64.urlsafe_b64encode(url.encode()).decode().strip("=")

def check_url_virustotal(url: str) -> dict:
    """
    Check the reputation of a URL using the VirusTotal API.
    Returns analysis results if key exists, otherwise returns mock check.
    """
    api_key = settings.VIRUSTOTAL_API_KEY
    if not api_key:
        logger.warning("VIRUSTOTAL_API_KEY is not configured. Returning mock/default response.")
        # Simulating safe for standard urls, but suspicious for URLs containing "malicious" or "phish"
        lower_url = url.lower()
        if "phish" in lower_url or "scam" in lower_url or "malicious" in lower_url:
            return {
                "scanned": True,
                "status": "flagged",
                "positives": 3,
                "total": 75,
                "details": {"malicious": 3, "suspicious": 1, "harmless": 71}
            }
        return {
            "scanned": False,
            "status": "unrated/clean",
            "positives": 0,
            "total": 75,
            "details": {"malicious": 0, "suspicious": 0, "harmless": 75}
        }

    url_id = encode_url_for_vt(url)
    api_url = f"https://www.virustotal.com/api/v3/urls/{url_id}"
    headers = {
        "x-apikey": api_key,
        "accept": "application/json"
    }

    try:
        response = requests.get(api_url, headers=headers, timeout=5)
        if response.status_code == 200:
            data = response.json()
            stats = data.get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
            positives = stats.get("malicious", 0) + stats.get("suspicious", 0)
            total = sum(stats.values())
            
            return {
                "scanned": True,
                "status": "flagged" if positives > 0 else "clean",
                "positives": positives,
                "total": total,
                "details": stats
            }
        elif response.status_code == 404:
            # URL hasn't been scanned by VT yet
            return {
                "scanned": False,
                "status": "unrated",
                "positives": 0,
                "total": 0,
                "details": {}
            }
        else:
            logger.error(f"VirusTotal API returned status code {response.status_code}")
            return {"scanned": False, "error": f"API Error: {response.status_code}"}
            
    except requests.RequestException as e:
        logger.error(f"Error connecting to VirusTotal API: {e}")
        return {"scanned": False, "error": str(e)}
