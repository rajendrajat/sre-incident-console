"""FastAPI backend entrypoint for NetOps & SRE Incident Console."""

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from auth import router as auth_router
from db import get_connection
from routes.aws_routes import router as aws_router
from routes.diagnostics import router as diagnostics_router
from routes.incidents import router as incidents_router

load_dotenv(Path(__file__).resolve().parent / ".env")

app = FastAPI(
    title="NetOps & SRE Incident Console API",
    version="1.0.0",
    description="Full-stack CloudOps, Security Group audit, Network/TLS diagnostics, and Incident RCA API.",
)

frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(aws_router)
app.include_router(diagnostics_router)
app.include_router(incidents_router)


@app.get("/api/health")
def health_check():
    """Verify API process and PostgreSQL database connectivity."""
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1 AS ok;")
                row = cur.fetchone()
        return {"status": "ok", "database": "connected" if row and row["ok"] == 1 else "unknown"}
    except Exception as exc:
        return {"status": "degraded", "database": f"error: {exc}"}
