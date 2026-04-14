"""
Email Feature Extractor
Cleans and preprocesses raw email text for TF-IDF classification.
"""
import re


PHISHING_KEYWORDS = [
    "verify your account", "click here", "urgent", "suspended",
    "confirm your identity", "password", "bank account", "won",
    "prize", "lottery", "congratulations", "free", "limited time",
    "act now", "your account has been", "update your payment",
    "unauthorized access", "suspicious activity", "dear customer",
    "security alert", "login attempt", "reset your password"
]

SAFE_KEYWORDS = [
    "meeting", "attached", "project", "report", "schedule",
    "following up", "regards", "sincerely", "please find",
    "as discussed", "invoice", "documentation", "update"
]


def clean_email_text(raw_text: str) -> str:
    """Clean and normalize raw email text for vectorization."""
    text = raw_text.lower()
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', ' ', text)
    # Remove URLs (replace with token)
    text = re.sub(r'http\S+|www\.\S+', ' urltoken ', text)
    # Remove email addresses
    text = re.sub(r'\S+@\S+', ' emailtoken ', text)
    # Remove special characters but keep spaces
    text = re.sub(r'[^a-z0-9\s]', ' ', text)
    # Collapse whitespace
    text = re.sub(r'\s+', ' ', text).strip()
    return text


def generate_email_explanation(raw_text: str, label: str, score: float) -> list[str]:
    """Generate explanation bullets for email classification result."""
    text_lower = raw_text.lower()
    explanations = []

    found_phishing = [kw for kw in PHISHING_KEYWORDS if kw in text_lower]
    found_safe = [kw for kw in SAFE_KEYWORDS if kw in text_lower]

    if found_phishing:
        explanations.append(f"Contains {len(found_phishing)} phishing keyword(s): \"{found_phishing[0]}\"{', \"' + found_phishing[1] + '\"' if len(found_phishing) > 1 else ''}")

    # Check for urgency language
    if re.search(r'\b(urgent|immediately|asap|action required|expires|deadline)\b', text_lower):
        explanations.append("Uses urgency/pressure language — common manipulation tactic in phishing emails")

    # Check for generic salutation
    if re.search(r'\b(dear customer|dear user|dear account|hello member)\b', text_lower):
        explanations.append("Uses generic salutation ('Dear Customer') instead of your name — phishing indicator")

    # Check for reward language
    if re.search(r'\b(won|winner|prize|lottery|reward|congratulations|free gift)\b', text_lower):
        explanations.append("Contains reward/prize language — classic social engineering tactic")

    # Check for URL in text
    url_count = len(re.findall(r'http\S+|www\.\S+', text_lower))
    if url_count > 2:
        explanations.append(f"Contains {url_count} URLs — high link density is suspicious in emails")
    elif url_count > 0 and label == "Phishing":
        explanations.append("Contains clickable links that may redirect to fraudulent websites")

    # Check length
    if len(raw_text) < 100 and label == "Phishing":
        explanations.append("Very short email body — phishing emails are often brief to avoid detection")

    # Credential request
    if re.search(r'\b(password|ssn|social security|credit card|bank account|pin number|cvv)\b', text_lower):
        explanations.append("Requests sensitive credentials (password, bank/card info) — no legitimate service asks for this via email")

    # Impersonation check
    if re.search(r'\b(paypal|amazon|apple|google|microsoft|netflix|facebook|irs|fbi)\b', text_lower):
        explanations.append("Impersonates a well-known brand or authority — verify sender domain before clicking anything")

    if label == "Safe" and not explanations:
        if found_safe:
            explanations.append(f"Contains professional business language: \"{found_safe[0]}\"")
        explanations.append("No phishing keywords, urgency triggers, or credential requests detected")
        explanations.append("Email structure matches typical legitimate correspondence patterns")

    return explanations if explanations else ["Email content analyzed — no strong phishing indicators found"]
