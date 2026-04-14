"""
URL Feature Extractor
Extracts 15+ features from a URL string for ML classification.
"""
import re
import math
from urllib.parse import urlparse

# Known URL shorteners
SHORTENERS = {
    "bit.ly", "tinyurl.com", "goo.gl", "ow.ly", "t.co", "buff.ly",
    "adf.ly", "bl.ink", "is.gd", "cli.gs", "pic.gd", "rebrand.ly",
    "short.link", "cutt.ly", "shorte.st", "linktr.ee"
}

# Suspicious TLDs
SUSPICIOUS_TLDS = {
    "xyz", "tk", "ml", "ga", "cf", "gq", "pw", "top", "club",
    "work", "party", "gdn", "loan", "date", "faith", "stream",
    "download", "racing", "win", "bid", "accountant", "science"
}

# Brands commonly spoofed
BRAND_KEYWORDS = [
    "paypal", "apple", "amazon", "google", "microsoft", "facebook",
    "instagram", "netflix", "bank", "secure", "login", "verify",
    "account", "update", "confirm", "ebay", "chase", "wellsfargo"
]

def extract_url_features(url: str) -> dict:
    """Extract a feature dictionary from a URL string."""

    # Sanitize
    url = url.strip()
    if not url.startswith(("http://", "https://")):
        url = "http://" + url

    parsed = urlparse(url)
    domain = parsed.netloc.lower()
    path = parsed.path.lower()
    full_url = url.lower()

    # Remove www
    domain_clean = re.sub(r'^www\.', '', domain)

    # --- Individual features ---
    url_length = len(url)
    
    # Count digits in URL
    digit_count = sum(c.isdigit() for c in full_url)
    digit_ratio = digit_count / max(url_length, 1)

    # Special character counts
    special_chars = re.findall(r'[@\-_~%\$\!\^\&\*\(\)\+\=\{\}\[\]\|\\\:\;\"\'\<\>\,\?\/\#]', full_url)
    special_char_count = len(special_chars)

    # HTTPS
    has_https = 1 if parsed.scheme == "https" else 0

    # Subdomain count (dots in domain minus 1 for TLD)
    subdomain_count = max(0, domain.count(".") - 1)

    # Path depth
    path_depth = len([p for p in path.split("/") if p])

    # TLD suspicion
    try:
        tld = domain_clean.rsplit(".", 1)[-1]
    except IndexError:
        tld = ""
    suspicious_tld = 1 if tld in SUSPICIOUS_TLDS else 0

    # IP address in host
    has_ip = 1 if re.match(r'^\d{1,3}(\.\d{1,3}){3}', domain) else 0

    # URL shortener
    is_shortener = 1 if domain_clean in SHORTENERS or domain in SHORTENERS else 0

    # Hyphen count in domain
    hyphen_count = domain.count("-")

    # At symbol (redirect trick)
    has_at_symbol = 1 if "@" in full_url else 0

    # Double slash in path (redirect)
    has_double_slash = 1 if "//" in path else 0

    # Brand keyword spoofing
    contains_brand = 1 if any(b in full_url for b in BRAND_KEYWORDS) else 0

    # Encoded characters
    encoded_chars = len(re.findall(r'%[0-9a-fA-F]{2}', full_url))

    # Query params count
    query_params = len(parsed.query.split("&")) if parsed.query else 0

    # Entropy (high entropy = randomly generated domain)
    def shannon_entropy(s):
        if not s:
            return 0
        freq = {}
        for c in s:
            freq[c] = freq.get(c, 0) + 1
        entropy = -sum((v / len(s)) * math.log2(v / len(s)) for v in freq.values())
        return round(entropy, 4)

    domain_entropy = shannon_entropy(domain_clean.split(".")[0] if "." in domain_clean else domain_clean)

    features = {
        "url_length": url_length,
        "digit_ratio": round(digit_ratio, 4),
        "special_char_count": special_char_count,
        "has_https": has_https,
        "subdomain_count": subdomain_count,
        "path_depth": path_depth,
        "suspicious_tld": suspicious_tld,
        "has_ip": has_ip,
        "is_shortener": is_shortener,
        "hyphen_count": hyphen_count,
        "has_at_symbol": has_at_symbol,
        "has_double_slash": has_double_slash,
        "contains_brand": contains_brand,
        "encoded_chars": encoded_chars,
        "query_params": query_params,
        "domain_entropy": domain_entropy,
    }
    return features


def features_to_vector(features: dict) -> list:
    """Convert feature dict to ordered list for ML model input."""
    keys = [
        "url_length", "digit_ratio", "special_char_count", "has_https",
        "subdomain_count", "path_depth", "suspicious_tld", "has_ip",
        "is_shortener", "hyphen_count", "has_at_symbol", "has_double_slash",
        "contains_brand", "encoded_chars", "query_params", "domain_entropy"
    ]
    return [features[k] for k in keys]


def generate_explanation(features: dict, label: str) -> list[str]:
    """Generate human-readable explanation bullets from features."""
    explanations = []

    if features["url_length"] > 75:
        explanations.append(f"Abnormally long URL ({features['url_length']} characters) — often used to hide malicious destinations")

    if not features["has_https"]:
        explanations.append("No HTTPS detected — connection is not encrypted and could be intercepted")

    if features["suspicious_tld"]:
        explanations.append("Uses a high-risk top-level domain (e.g., .xyz, .tk, .ml) — commonly abused by attackers")

    if features["has_ip"]:
        explanations.append("URL contains a raw IP address instead of a domain — strong indicator of phishing")

    if features["is_shortener"]:
        explanations.append("Uses a URL shortener — hides the real destination URL")

    if features["has_at_symbol"]:
        explanations.append("Contains '@' symbol — browser may redirect to a different host than shown")

    if features["contains_brand"]:
        explanations.append("Contains a well-known brand name in the URL — common phishing spoofing technique")

    if features["special_char_count"] > 5:
        explanations.append(f"High number of special characters ({features['special_char_count']}) — often indicates URL obfuscation")

    if features["subdomain_count"] > 2:
        explanations.append(f"Excessive subdomains ({features['subdomain_count']}) — used to make URLs look legitimate")

    if features["hyphen_count"] > 2:
        explanations.append(f"Multiple hyphens in domain ({features['hyphen_count']}) — common in fake brand domains")

    if features["encoded_chars"] > 2:
        explanations.append(f"URL contains {features['encoded_chars']} encoded characters — may be hiding malicious content")

    if features["domain_entropy"] > 3.5:
        explanations.append(f"Domain has high randomness (entropy {features['domain_entropy']}) — likely auto-generated")

    if features["digit_ratio"] > 0.2:
        explanations.append(f"Unusually high proportion of digits in URL ({round(features['digit_ratio']*100)}%) — suspicious pattern")

    if label == "Safe" and not explanations:
        explanations.append("URL appears legitimate — uses HTTPS, clean domain structure, and no suspicious patterns")
        explanations.append("Domain does not match known phishing indicators")

    return explanations if explanations else ["No major threat indicators detected in URL structure"]
