"""
Train Email Phishing Classifier
TF-IDF + Logistic Regression on synthetic email corpus.
Run: python -m backend.train.train_email_model
"""
import os
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

# ─── Synthetic Email Corpus ───────────────────────────────────────────────────
PHISHING_EMAILS = [
    "Dear Customer, Your account has been suspended. Click here immediately to verify your identity and restore access. This is urgent!",
    "Congratulations! You have won a $1,000 Amazon gift card. Click the link below to claim your prize. Act now before it expires!",
    "URGENT: Suspicious login attempt detected on your PayPal account. Please confirm your password and bank account details immediately.",
    "Dear valued user, Your Netflix subscription has expired. Update your payment information now to continue watching: http://netflix-update.xyz",
    "Your Apple ID has been locked due to unauthorized access. Verify your account by clicking here or it will be permanently deleted.",
    "You have received a secure message from your bank. Please login to review an important notice about your account security.",
    "FINAL NOTICE: Your Microsoft account will be deactivated in 24 hours. Confirm your credentials to prevent closure.",
    "Dear Sir/Madam, I am a Nigerian prince seeking your assistance transferring $4.5 million. You will receive 30% commission.",
    "Verify your identity NOW! We detected suspicious activity. Go to http://secure-login-verify.tk and enter your SSN.",
    "You are a winner! Our annual lottery has selected your email. Send your credit card details to claim $50,000.",
    "ACTION REQUIRED: Your Google account needs verification. Reset your password immediately or lose access: http://google-reset.xyz",
    "Dear Account Holder, your bank transaction has been put on hold. Provide your account number and PIN to complete the transfer.",
    "FREE iPhone 15 giveaway! Limited time offer. Click now and enter your shipping address and credit card to cover handling.",
    "Your Amazon order has been compromised. Urgently confirm your account details to secure your next delivery.",
    "Important security notice: We have detected unusual login on your Facebook account. Click here to secure your account now.",
    "Congratulations user! You have been selected for our exclusive reward program. Verify using your social security number today.",
    "Dear Customer, Click the link to avoid account suspension: http://paypa1-secure.ml/verify - This expires in 2 hours.",
    "Your IRS tax refund of $3,240 is pending. Provide your bank routing number to receive your refund within 24 hours.",
    "Login alert: Someone accessed your account from Russia. If this wasn't you, click here immediately to change your password.",
    "You've been approved for a $10,000 loan. No credit check needed. Just provide your bank details to receive funds today.",
    "ALERT: Your email storage is 98% full. Click here to upgrade for free before your account is deleted permanently.",
    "Security team has flagged your account. Failure to verify in 12 hours will result in permanent suspension. Act now.",
    "Dear Member, Your subscription to our service is about to expire. Login now with your credentials to renew at no cost.",
    "Walmart has chosen you for a $500 gift card survey. Complete it now and enter your card details to receive your reward.",
    "You have a pending inheritance of $2.8 million. Contact our lawyer with your bank details to receive your claim.",
]

HAM_EMAILS = [
    "Hi team, please find attached the quarterly report for your review. Let me know if you have any questions.",
    "Following up on our meeting yesterday, I've updated the project timeline. Please review and confirm if this works for everyone.",
    "The conference schedule has been finalized. Registration closes on Friday. Please confirm your attendance by Thursday.",
    "Thanks for the presentation today. The client was impressed with the proposal. Looking forward to next steps.",
    "Could you please send me the updated invoice for the March services? We need it for our accounting records.",
    "Reminder: Team standup tomorrow at 9 AM. Please come prepared with your weekly updates and blockers.",
    "I've reviewed the code changes you submitted. Everything looks good. Approved and merged to main branch.",
    "Here is the documentation for the new API endpoints as discussed. Please integrate and let me know if any changes needed.",
    "Just checking in on the status of the design mockups. Do you have an ETA for the first draft?",
    "The server maintenance window is scheduled for Sunday 2-4 AM. Brief downtime expected. Systems will be back online by 4 AM.",
    "Happy to announce we've reached our Q1 targets! Great work everyone. Details in the attached spreadsheet.",
    "Please find the meeting notes from today's strategy session. Action items are highlighted in yellow.",
    "The new office supplies have arrived. Please collect your items from the storage room on the 3rd floor.",
    "Your leave request for April 5-8 has been approved. Please ensure your tasks are delegated before you leave.",
    "Sending over the contract for your signature. Please review sections 3 and 5 especially. Return signed copy by Friday.",
    "Hi, just wanted to let you know your package has shipped and will arrive Thursday. Tracking number: 9400111899221234567.",
    "The board meeting agenda has been shared to your calendar. Please review the materials attached beforehand.",
    "Great catching up today! I'll send over the proposal draft by Wednesday. Looking forward to working together.",
    "This is a reminder that your dental appointment is scheduled for Thursday, April 10th at 2:30 PM.",
    "The library books you requested are now available for pickup. You have 7 days to collect them.",
    "Your order #45892 has been delivered successfully. If you have any issues, contact customer support.",
    "Team, please complete the mandatory security training by end of month. Login to the training portal with your company credentials.",
    "Attached is the updated employee handbook. Key changes are on pages 12, 18, and 24. Please acknowledge receipt.",
    "The project kickoff meeting is confirmed for next Monday at 10 AM in Room B. Dial-in details below.",
    "Hi there, I'm reaching out because we worked together at the DevConf. Would love to reconnect and discuss a potential collaboration.",
]

# ─── Build dataset ────────────────────────────────────────────────────────────
print("[*] Preparing email training corpus...")
texts = PHISHING_EMAILS + HAM_EMAILS
labels = [1] * len(PHISHING_EMAILS) + [0] * len(HAM_EMAILS)  # 1=phishing, 0=safe

# Augment dataset with variations
augmented_texts = []
augmented_labels = []
import random
random.seed(42)
for text, label in zip(texts, labels):
    augmented_texts.append(text)
    augmented_labels.append(label)
    # Simple augmentation: lowercase, add filler prefix/suffix
    augmented_texts.append(text.lower() + " please respond as soon as possible." if label == 1 else text.lower())
    augmented_labels.append(label)

X_train, X_test, y_train, y_test = train_test_split(
    augmented_texts, augmented_labels, test_size=0.2, random_state=42, stratify=augmented_labels
)

# ─── Build Pipeline ───────────────────────────────────────────────────────────
print("[*] Training TF-IDF + Logistic Regression pipeline...")
pipeline = Pipeline([
    ("tfidf", TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=5000,
        stop_words="english",
        sublinear_tf=True,
    )),
    ("clf", LogisticRegression(
        C=1.0,
        max_iter=1000,
        random_state=42,
        class_weight="balanced"
    ))
])
pipeline.fit(X_train, y_train)

# ─── Evaluate ─────────────────────────────────────────────────────────────────
y_pred = pipeline.predict(X_test)
print("\n[*] Classification Report:")
print(classification_report(y_test, y_pred, target_names=["Safe", "Phishing"]))

# ─── Save ────────────────────────────────────────────────────────────────────
os.makedirs("backend/models", exist_ok=True)
joblib.dump(pipeline, "backend/models/email_model.joblib")
print("[OK] Model saved to backend/models/email_model.joblib")
