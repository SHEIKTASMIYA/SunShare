# SunShare — Local Setup Guide (React + Spring Boot + MySQL + Python ML)

## Prerequisites
- **Java 17+** (verified with Java 25 & Maven Wrapper `./mvnw.cmd`)
- **MySQL 8.0+** with `sunshare_db` imported from `sunshare_backup.sql`
- **Python 3.11+** (verified with Python 3.13.7)
- **Node.js 20+** & **npm**

---

## 1. Database Setup (MySQL)
1. Ensure `sunshare_db` exists and `sunshare_backup.sql` is loaded.
2. Optionally run `schema_ai_migration.sql` (Spring Boot `AiStorageDAO` also creates `ai_anomaly_alerts`, `ai_prediction_logs`, and `ai_recommendations` automatically if missing).

---

## 2. Start Python FastAPI ML Service (Port 8000)
```powershell
cd datasets\sunshare-ml
pip install -r requirements.txt
$env:SUNSHARE_REQUIRE_API_KEY="false"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
To enable internal API key protection:
```powershell
$env:SUNSHARE_REQUIRE_API_KEY="true"
$env:SUNSHARE_INTERNAL_API_KEY="your-shared-secret"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

---

## 3. Start Spring Boot Backend (Port 8080)
Set database credentials (and matching ML key if enabled):
```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-mysql-password"
# Optional if API key enabled in Python:
# $env:SUNSHARE_INTERNAL_API_KEY="your-shared-secret"
.\mvnw.cmd spring-boot:run
```

---

## 4. Start React Frontend (Port 5173)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`, log in as a Prosumer, Community Member, or Coordinator, and click **AI & ML Insights** in the sidebar.

---

## 5. Verification Commands
- **Python ML tests**: `cd datasets\sunshare-ml; python -m pytest -v` (19 tests)
- **Spring Boot ML unit tests**: `.\mvnw.cmd test "-Dtest=MlServiceClientTest,MlIntegrationServiceTest"` (7 tests)
- **Frontend lint & build**: `cd frontend; npm run lint; npm run build`
