# CyberSec AI Phishing Shield & SOC Analytics Dashboard

A production-level, multi-layered cybersecurity platform that detects phishing URLs, email/SMS scam messages, and malicious QR codes. The project integrates an AI/ML detection pipeline, a real-time Manifest V3 Chrome Extension, and an obsidian glassmorphism SOC analytics dashboard.

---

## 🛠️ Technology Stack
- **Backend**: FastAPI, SQLAlchemy, SQLite (Default development database) / PostgreSQL (Ready).
- **Frontend Dashboard**: React, TailwindCSS, Recharts, Lucide Icons, Vite.
- **Chrome Extension**: Vanilla HTML5/CSS3 (Glassmorphism), Manifest V3 Service Workers.
- **AI/ML Engine**: Scikit-Learn (Random Forest URL Lexical Classifier & TF-IDF Scam Text Classifier).
- **Threat Intel APIs**: VirusTotal URL API (v3), Google Safe Browsing Lookup API (v4).

---

## 📂 Project Structure
```text
CyberSec/
├── backend/
│   ├── app/
│   │   ├── services/
│   │   │   ├── scan_service.py     # Scanning orchestrator (ML + DB + APIs)
│   │   │   ├── vt_service.py       # VirusTotal v3 Client
│   │   │   └── gsb_service.py      # Google Safe Browsing v4 Client
│   │   ├── auth.py                 # JWT token creation & Direct Bcrypt hashing
│   │   ├── config.py               # Env configuration loader
│   │   ├── database.py             # SQLAlchemy engine & sessionmaker
│   │   ├── main.py                 # FastAPI endpoints & CORS
│   │   ├── models.py               # SQLAlchemy Database schemas
│   │   └── schemas.py              # Pydantic validation schemas
│   ├── .env.example                # Template configurations
│   ├── .env                        # Active configurations
│   └── requirements.txt            # Python dependencies
├── ml/
│   ├── models/
│   │   ├── url_model.pkl           # Serialized URL Classifier
│   │   └── nlp_model.pkl           # Serialized NLP Text Classifier
│   ├── feature_extractor.py        # Entropy, Subdomain, and Lexical extraction
│   └── train_models.py             # Synthetic data generators & ML training pipeline
├── database/
│   └── init_db.py                  # Table constructor & historical log seed
├── extension/
│   ├── icons/                      # Programmatic 16x16, 48x48, 128x128 PNG icons
│   ├── background.js               # Service Worker monitoring tab changes
│   ├── popup.html                  # Popup HTML panel
│   ├── popup.css                   # Glassmorphic popup styling
│   ├── popup.js                    # Popup interactive driver
│   ├── manifest.json               # Chrome Extension Manifest V3 configuration
│   └── generate_icons.py           # Helper to draw PNG icons using OpenCV
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx       # Chart visualizer & stats reporter
│   │   │   ├── ScanCenter.jsx      # Tabs for URL, SMS, and QR files
│   │   │   ├── HistoryList.jsx     # Log database with detail drawers
│   │   │   ├── StatsCards.jsx      # Metric summaries widgets
│   │   │   ├── Login.jsx           # Glassmorphic login page
│   │   │   └── Signup.jsx          # Glassmorphic registration page
│   │   ├── App.jsx                 # Routing and session core
│   │   ├── index.css               # Tailwind & custom CSS layers
│   │   └── main.jsx                # React DOM renderer
│   ├── package.json                # Node dependencies
│   ├── postcss.config.js           # PostCSS Tailwind config
│   ├── tailwind.config.js          # Extended cyber themes
│   └── vite.config.js              # Vite server settings
└── README.md                       # Documentation
```

---

## 🚀 Setup & Launch Instructions

### Phase 1: Machine Learning & Database Setup
1. **Initialize a Terminal** and navigate to the project root directory.
2. **Install Python dependencies**:
   ```bash
   pip install -r backend/requirements.txt
   ```
3. **Train the ML Models**:
   ```bash
   python ml/train_models.py
   ```
   *This generates synthetic URL & scam datasets, evaluates the Random Forest models (100% accuracy on standard splits), and writes `url_model.pkl` and `nlp_model.pkl`.*
4. **Seed the Threat Database**:
   ```bash
   python database/init_db.py
   ```
   *Creates the tables and seeds historical events representing 7 days of logs.*

### Phase 2: Launch the Backend Server
1. Run the FastAPI development server:
   ```bash
   uvicorn backend.app.main:app --reload --port 8000
   ```
2. The server will launch on `http://127.0.0.1:8000`. You can inspect the Swagger docs at `http://127.0.0.1:8000/docs`.

### Phase 3: Launch the Frontend SOC Dashboard
1. Open a new terminal in `frontend/` directory.
2. Install npm modules:
   ```bash
   npm install
   ```
3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
4. The dashboard will load on `http://localhost:5173`.
5. **Login Credentials**:
   - **Operator ID**: `secops_analyst`
   - **Access Key**: `analyst_secure_password_2026`

### Phase 4: Install the Chrome Extension
1. Open Google Chrome and navigate to `chrome://extensions/`.
2. Toggle **Developer mode** (top right).
3. Click **Load unpacked** (top left).
4. Select the `extension/` directory of this codebase.
5. The **CyberSec AI Phishing Shield** is now active! Browse HTTP pages to observe automatic badge updates, or open the popup to run manual scans.

---

## 🛡️ Security Features
1. **Input Sanitization**: Input strings are trimmed and validated via Pydantic model rules preventing basic buffer overflows or garbage parsing.
2. **SQL Injection Prevention**: Built entirely with SQLAlchemy's Parameterized ORM queries, eliminating the risk of raw SQL injection attacks.
3. **Direct Bcrypt Hashing**: Password handling leverages direct integration with the compiled `bcrypt` library to secure analyst authentication.
4. **XSS Protection**: React's safe element rendering automatically escapes output bindings.

---

## 🔌 API Documentation
- `POST /auth/register` - Create new analyst credentials.
- `POST /auth/login` - Authenticate credentials and receive a JWT token.
- `POST /scan-url` - Multi-layered URL classification scan (ML + lexical rules + VT + Google Safe Browsing).
- `POST /scan-message` - Classify text content for urgency, financial theft indicators, and scam phrases.
- `POST /scan-qr` - Accept image files containing QR codes, decode URLs, and execute reputational checks.
- `GET /history` - Access logged scans corresponding to the authenticated operator.
- `GET /dashboard/stats` - Access aggregated counts, trends, and severity distributions.
