"""
Train User Behavior Anomaly Detector
Isolation Forest on synthetic behavior feature dataset.
Run: python -m backend.train.train_behavior_model
"""
import os
import random
import numpy as np
import joblib
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

random.seed(42)
np.random.seed(42)

# ─── Feature Schema ───────────────────────────────────────────────────────────
# [login_hour, session_duration_min, failed_attempts, requests_per_min,
#  download_mb, unique_ips, typing_speed_wpm, mouse_movement_score,
#  night_activity_ratio, country_change]

def make_normal_behavior():
    """Typical legitimate user behavior."""
    hour = random.choice(list(range(8, 20)))  # business hours
    return [
        hour,
        random.uniform(5, 90),       # session_duration_min
        random.randint(0, 1),        # failed_attempts
        random.uniform(1, 15),       # requests_per_min
        random.uniform(0, 50),       # download_mb
        1,                           # unique_ips (single IP)
        random.uniform(40, 80),      # typing_speed_wpm
        random.uniform(60, 100),     # mouse_movement_score (natural movement)
        random.uniform(0, 0.1),      # night_activity_ratio
        0,                           # country_change
    ]


def make_anomalous_behavior():
    """Anomalous user behavior (attack patterns)."""
    scenario = random.randint(0, 3)
    if scenario == 0:
        # Late-night mass requests (bot activity)
        return [
            random.choice([0, 1, 2, 3, 4, 23]),
            random.uniform(1, 10),
            random.randint(0, 2),
            random.uniform(80, 300),   # very high requests/min
            random.uniform(500, 2000), # large download
            random.randint(1, 3),
            random.uniform(200, 500),  # superhuman typing
            random.uniform(5, 30),     # robotic mouse movement
            random.uniform(0.7, 1.0),
            0,
        ]
    elif scenario == 1:
        # Credential stuffing (many failed logins)
        return [
            random.randint(0, 23),
            random.uniform(0.5, 5),
            random.randint(10, 50),    # many failed attempts
            random.uniform(20, 100),
            random.uniform(0, 10),
            random.randint(2, 8),      # multiple IPs
            random.uniform(100, 300),
            random.uniform(10, 40),
            random.uniform(0.3, 0.9),
            random.choice([0, 1]),
        ]
    elif scenario == 2:
        # Geo-anomaly (sudden country change)
        return [
            random.randint(0, 23),
            random.uniform(2, 30),
            random.randint(0, 2),
            random.uniform(5, 40),
            random.uniform(0, 200),
            random.randint(1, 4),
            random.uniform(30, 70),
            random.uniform(40, 80),
            random.uniform(0.2, 0.8),
            1,                         # country_change
        ]
    else:
        # Data exfiltration
        return [
            random.randint(1, 5),      # early morning
            random.uniform(120, 480),  # very long session
            random.randint(0, 1),
            random.uniform(10, 50),
            random.uniform(1000, 5000),# massive download
            1,
            random.uniform(30, 60),
            random.uniform(20, 60),
            random.uniform(0.5, 1.0),
            0,
        ]


# ─── Build Dataset ────────────────────────────────────────────────────────────
print("[*] Generating synthetic behavior dataset...")
n_normal = 1800
n_anomaly = 200

X_normal = np.array([make_normal_behavior() for _ in range(n_normal)])
X_anomaly = np.array([make_anomalous_behavior() for _ in range(n_anomaly)])

# Isolation Forest trains on normal data only (unsupervised)
X_train = X_normal

# ─── Build Pipeline ───────────────────────────────────────────────────────────
print("[*] Training Isolation Forest anomaly detector...")
pipeline = Pipeline([
    ("scaler", StandardScaler()),
    ("iso_forest", IsolationForest(
        n_estimators=200,
        contamination=0.08,
        random_state=42,
        max_features=1.0,
    ))
])
pipeline.fit(X_train)

# ─── Validate ─────────────────────────────────────────────────────────────────
from sklearn.metrics import classification_report
X_eval = np.vstack([X_normal[:200], X_anomaly])
y_eval = np.array([1] * 200 + [-1] * n_anomaly)
y_pred = pipeline.predict(X_eval)
print("\n[*] Anomaly Detection Validation:")
print(f"  Normal correctly identified: {(y_pred[:200] == 1).sum()} / 200")
print(f"  Anomalous correctly flagged: {(y_pred[200:] == -1).sum()} / {n_anomaly}")

# ─── Save ─────────────────────────────────────────────────────────────────────
os.makedirs("backend/models", exist_ok=True)
joblib.dump(pipeline, "backend/models/behavior_model.joblib")
print("[OK] Model saved to backend/models/behavior_model.joblib")
