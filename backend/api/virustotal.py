"""
VirusTotal Integration — Aegis AI Backend
Queries the VirusTotal v3 API for a given URL.
Set VIRUSTOTAL_API_KEY in your environment to enable.
Without the key, the function returns a graceful "unavailable" response.
"""
import os
import base64
import httpx
from typing import Optional

VT_API_KEY = os.getenv("VIRUSTOTAL_API_KEY", "")
VT_BASE    = "https://www.virustotal.com/api/v3"


def _b64_url(url: str) -> str:
    """VirusTotal expects URL IDs as base64url-encoded (no padding)."""
    return base64.urlsafe_b64encode(url.encode()).rstrip(b"=").decode()


def query_virustotal(url: str) -> dict:
    """
    Returns a dict with VirusTotal scan results, or a fallback dict if
    the API key is not set or the request fails.
    """
    if not VT_API_KEY:
        return {
            "available": False,
            "reason": "VIRUSTOTAL_API_KEY not configured",
        }

    headers = {"x-apikey": VT_API_KEY}
    url_id  = _b64_url(url)

    try:
        with httpx.Client(timeout=10) as client:
            # First try to GET the existing analysis
            resp = client.get(f"{VT_BASE}/urls/{url_id}", headers=headers)

            if resp.status_code == 404:
                # Submit URL for scanning
                post_resp = client.post(
                    f"{VT_BASE}/urls",
                    headers=headers,
                    data={"url": url},
                )
                if post_resp.status_code not in (200, 201):
                    return {
                        "available": False,
                        "reason": f"VT submission failed: {post_resp.status_code}",
                    }
                analysis_id = post_resp.json()["data"]["id"]
                analysis_resp = client.get(
                    f"{VT_BASE}/analyses/{analysis_id}",
                    headers=headers,
                )
                if analysis_resp.status_code != 200:
                    return {
                        "available": False,
                        "reason": "VT analysis not ready yet",
                    }
                data = analysis_resp.json()["data"]["attributes"]
                stats = data.get("stats", {})
            elif resp.status_code == 200:
                attrs = resp.json()["data"]["attributes"]
                stats = attrs.get("last_analysis_stats", {})
                # Also pull per-engine results
                engines = attrs.get("last_analysis_results", {})
                flagging = [
                    name for name, res in engines.items()
                    if res.get("category") in ("malicious", "suspicious")
                ]
                return {
                    "available": True,
                    "malicious":  stats.get("malicious", 0),
                    "suspicious": stats.get("suspicious", 0),
                    "harmless":   stats.get("harmless", 0),
                    "undetected": stats.get("undetected", 0),
                    "total_engines": sum(stats.values()),
                    "flagging_engines": flagging[:8],   # top 8 names
                    "reputation": attrs.get("reputation", 0),
                    "last_analysis_date": attrs.get("last_analysis_date", None),
                }
            else:
                return {
                    "available": False,
                    "reason": f"VT HTTP {resp.status_code}",
                }

        return {
            "available": True,
            "malicious":  stats.get("malicious", 0),
            "suspicious": stats.get("suspicious", 0),
            "harmless":   stats.get("harmless", 0),
            "undetected": stats.get("undetected", 0),
            "total_engines": sum(stats.values()),
            "flagging_engines": [],
            "reputation": 0,
            "last_analysis_date": None,
        }

    except Exception as exc:
        return {
            "available": False,
            "reason": f"VT request error: {str(exc)}",
        }
