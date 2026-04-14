"""
Train URL Phishing Detection Model
Uses Random Forest on synthetic URL feature dataset.
Run: python -m backend.train.train_url_model
"""
import os
import random
import numpy as np
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

# ─── Reproducibility ────────────────────────────────────────────────────────
random.seed(42)
np.random.seed(42)

# ─── Synthetic Dataset Generation ────────────────────────────────────────────
def make_safe_url_features():
    """Simulate features of a typical legitimate URL."""
    return [
        random.randint(20, 60),       # url_length
        round(random.uniform(0, 0.08), 4),  # digit_ratio
        random.randint(0, 3),         # special_char_count
        1,                            # has_https
        random.randint(0, 1),         # subdomain_count
        random.randint(1, 3),         # path_depth
        0,                            # suspicious_tld
        0,                            # has_ip
        0,                            # is_shortener
        random.randint(0, 1),         # hyphen_count
        0,                            # has_at_symbol
        0,                            # has_double_slash
        0,                            # contains_brand
        0,                            # encoded_chars
        random.randint(0, 3),         # query_params
        round(random.uniform(2.0, 3.2), 4),  # domain_entropy
    ]


def make_phishing_url_features():
    """Simulate features of a typical phishing URL."""
    scenario = random.randint(0, 3)
    if scenario == 0:
        # Long obfuscated URL
        return [
            random.randint(80, 250),
            round(random.uniform(0.1, 0.35), 4),
            random.randint(6, 15),
            0,
            random.randint(2, 5),
            random.randint(3, 8),
            random.choice([0, 1]),
            0,
            0,
            random.randint(3, 7),
            random.choice([0, 1]),
            0,
            1,
            random.randint(2, 8),
            random.randint(4, 10),
            round(random.uniform(3.4, 4.2), 4),
        ]
    elif scenario == 1:
        # IP-based URL
        return [
            random.randint(30, 80),
            round(random.uniform(0.15, 0.4), 4),
            random.randint(2, 8),
            0,
            0,
            random.randint(1, 4),
            0,
            1,  # has_ip
            0,
            0,
            0,
            0,
            random.choice([0, 1]),
            0,
            random.randint(0, 5),
            round(random.uniform(3.0, 4.0), 4),
        ]
    elif scenario == 2:
        # Shortener-based
        return [
            random.randint(15, 30),
            round(random.uniform(0.05, 0.2), 4),
            random.randint(1, 4),
            random.choice([0, 1]),
            0,
            1,
            0,
            0,
            1,  # is_shortener
            0,
            0,
            0,
            0,
            0,
            0,
            round(random.uniform(2.5, 3.8), 4),
        ]
    else:
        # Suspicious TLD + brand spoof
        return [
            random.randint(40, 100),
            round(random.uniform(0.05, 0.2), 4),
            random.randint(3, 9),
            0,
            random.randint(1, 3),
            random.randint(1, 4),
            1,  # suspicious_tld
            0,
            0,
            random.randint(2, 5),
            random.choice([0, 1]),
            0,
            1,  # contains_brand
            random.randint(0, 4),
            random.randint(1, 6),
            round(random.uniform(3.2, 4.5), 4),
        ]


def make_suspicious_url_features():
    """Simulate borderline suspicious URL features (label=1 but lower risk)."""
    return [
        random.randint(50, 90),
        round(random.uniform(0.05, 0.18), 4),
        random.randint(3, 7),
        random.choice([0, 1]),
        random.randint(1, 3),
        random.randint(2, 5),
        random.choice([0, 1]),
        0,
        0,
        random.randint(1, 3),
        0,
        0,
        random.choice([0, 1]),
        random.randint(0, 3),
        random.randint(2, 6),
        round(random.uniform(3.0, 3.8), 4),
    ]


# ─── Build Dataset ────────────────────────────────────────────────────────────
print("[*] Generating synthetic URL dataset...")
n = 2000
X, y = [], []

for _ in range(n):
    choice = random.random()
    if choice < 0.45:
        X.append(make_safe_url_features())
        y.append(0)  # Safe
    elif choice < 0.75:
        X.append(make_phishing_url_features())
        y.append(2)  # Malicious
    else:
        X.append(make_suspicious_url_features())
        y.append(1)  # Suspicious

X = np.array(X)
y = np.array(y)

# ─── Train / Test Split ───────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# ─── Train Model ─────────────────────────────────────────────────────────────
print("[*] Training Random Forest classifier...")
model = RandomForestClassifier(
    n_estimators=200,
    max_depth=12,
    min_samples_leaf=2,
    random_state=42,
    class_weight="balanced"
)
model.fit(X_train, y_train)

# ─── Evaluate ─────────────────────────────────────────────────────────────────
y_pred = model.predict(X_test)
print("\n[*] Classification Report:")
print(classification_report(y_test, y_pred, target_names=["Safe", "Suspicious", "Malicious"]))

# ─── Save Model ──────────────────────────────────────────────────────────────
os.makedirs("backend/models", exist_ok=True)
joblib.dump(model, "backend/models/url_model.joblib")
print("[OK] Model saved to backend/models/url_model.joblib")
