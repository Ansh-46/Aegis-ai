# 🛡️ Aegis AI — Personal Cybersecurity Intelligence System

**AI-powered real-time threat detection**: phishing URL analysis, email scam classification, and user behavior anomaly detection — with an AI Explanation Engine that tells you *why* something is dangerous.

---

## 🚀 Features

| Feature | Technology | Description |
|---|---|---|
| 🔗 URL Phishing Detector | Random Forest (16 features) | Classifies URLs as Safe / Suspicious / Malicious |
| 📧 Email Scam Classifier | TF-IDF + Logistic Regression | Detects phishing emails using NLP |
| 🧑‍💻 Behavior Anomaly Detector | Isolation Forest | Flags unusual login/session patterns |
| 🧠 AI Explanation Engine | Rule-based feature analysis | Explains *why* a threat was flagged |
| 📊 Security Dashboard | React + Recharts | Full UI with charts, alerts, and scan history |

---

## 🏗️ Project Structure

```
aegis/
├── backend/
│   ├── api/
│   │   ├── main.py                    # FastAPI app
│   │   └── routes/
│   │       ├── url_checker.py         # POST /api/check-url
│   │       ├── email_classifier.py    # POST /api/check-email
│   │       ├── behavior.py            # POST /api/check-behavior
│   │       └── dashboard.py           # GET  /api/dashboard/stats
│   ├── feature_extractors/
│   │   ├── url_features.py            # 16-feature URL extractor
│   │   └── email_features.py          # NLP email preprocessor
│   ├── train/
│   │   ├── train_url_model.py         # Random Forest trainer
│   │   ├── train_email_model.py       # TF-IDF + LogReg trainer
│   │   └── train_behavior_model.py    # Isolation Forest trainer
│   ├── models/                        # Saved .joblib model files
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Sidebar.jsx
    │   │   ├── ThreatBadge.jsx
    │   │   ├── ScoreGauge.jsx
    │   │   └── ExplanationPanel.jsx
    │   ├── pages/
    │   │   ├── Dashboard.jsx
    │   │   ├── URLChecker.jsx
    │   │   ├── EmailChecker.jsx
    │   │   └── BehaviorMonitor.jsx
    │   ├── api/client.js
    │   ├── App.jsx
    │   └── index.css
    └── package.json
```

---

## ⚙️ Setup & Run

### 1. Backend — Python + FastAPI

```bash
# Install Python dependencies
pip install -r backend/requirements.txt

# Train all 3 ML models (run once)
python -m backend.train.train_url_model
python -m backend.train.train_email_model
python -m backend.train.train_behavior_model

# Start the API server
uvicorn backend.api.main:app --reload --port 8000
```

API docs available at: **http://localhost:8000/docs**

### 2. Frontend — React + Vite

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

## 🧠 ML Models

### URL Phishing Detector
- **Algorithm**: Random Forest (200 trees)
- **Features** (16): URL length, digit ratio, special char count, HTTPS, subdomain count, path depth, suspicious TLD, IP in URL, URL shortener, hyphen count, @ symbol, brand keywords, encoded chars, query params, domain entropy
- **Classes**: Safe (0), Suspicious (1), Malicious (2)

### Email Scam Classifier
- **Algorithm**: TF-IDF (bigrams, 5000 features) + Logistic Regression
- **Classes**: Safe (0), Phishing (1)

### Behavior Anomaly Detector
- **Algorithm**: Isolation Forest (unsupervised, trained on 1800 normal sessions)
- **Features** (10): login hour, session duration, failed attempts, requests/min, download volume, unique IPs, typing speed, mouse naturalness, night activity ratio, country change flag

---

## 🎯 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/check-url` | Analyze a URL for threats |
| `POST` | `/api/check-email` | Classify email as phishing or safe |
| `POST` | `/api/check-behavior` | Detect behavioral anomalies |
| `GET`  | `/api/dashboard/stats` | Get dashboard statistics |
| `GET`  | `/docs` | Swagger UI (interactive API docs) |

---

## 🔬 Example API Usage

```bash
# Check a URL
curl -X POST http://localhost:8000/api/check-url \
  -H "Content-Type: application/json" \
  -d '{"url": "http://paypa1-login.xyz/verify"}'

# Response:
# {
#   "label": "Malicious",
#   "score": 87,
#   "explanation": [
#     "No HTTPS detected",
#     "Uses a high-risk top-level domain (.xyz)",
#     "Contains brand spoofing keyword (paypa1)"
#   ],
#   "features": { ... }
# }
```

---

## 🎨 Tech Stack

- **Backend**: Python 3.11+, FastAPI, Uvicorn, scikit-learn, NumPy, joblib
- **Frontend**: React 18, Vite, Recharts, Lucide React, React Router v6
- **ML**: Random Forest, Isolation Forest, TF-IDF + Logistic Regression
- **Theme**: Dark cyberpunk — deep navy + electric blue + neon green

---

*Built as part of the Aegis AI Cybersecurity Intelligence System project.*
