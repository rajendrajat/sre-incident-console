# Setup Guide

## Option A: Run Full Stack With Docker Compose (Recommended)

```bash
git clone https://github.com/rajendrajat/sre-incident-console.git
cd sre-incident-console
docker compose up -d --build
```

Open **`http://localhost:5173`** in your browser.
*(Note: To allow `boto3` inside the backend container to inspect your AWS account locally, mount `~/.aws:/home/appuser/.aws:ro` or set `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` via an untracked `.env` file. On AWS EC2, it automatically uses the attached IAM Instance Role.)*

## Option B: Local Development (Postgres in Docker + Hot Reload)

1. Start PostgreSQL:
   ```bash
   docker compose up -d postgres
   ```
2. Configure backend environment:
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Install backend dependencies & run FastAPI:
   ```bash
   python -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
   cd backend && ..\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
   ```
4. Install frontend dependencies & run Vite:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
5. Open **`http://localhost:5173`**.
