"""API routes for running and storing 4-layer network/TLS diagnostic checks."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from auth import get_current_user
from db import get_connection
from services.probe_service import run_diagnostic_probe

router = APIRouter(prefix="/api/diagnostics", tags=["diagnostics"])


class RunDiagnosticRequest(BaseModel):
    target_url: str = Field(min_length=7, max_length=300)


@router.post("/run", status_code=201)
def run_check(body: RunDiagnosticRequest, current_user: dict = Depends(get_current_user)):
    """Run live DNS -> TCP -> TLS -> HTTP diagnostic check and save result to PostgreSQL."""
    result = run_diagnostic_probe(body.target_url.strip())
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO diagnostic_checks
                    (user_id, target_url, overall_up, dns_ms, tcp_ms, tls_ms, cert_days_left, http_status, http_ms, error_detail)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING *;
                """,
                (
                    current_user["id"],
                    result["target_url"],
                    result["overall_up"],
                    result["dns_ms"],
                    result["tcp_ms"],
                    result["tls_ms"],
                    result["cert_days_left"],
                    result["http_status"],
                    result["http_ms"],
                    result["error_detail"],
                ),
            )
            saved = cur.fetchone()
            conn.commit()
    return {"check": saved}


@router.get("/history")
def list_history(current_user: dict = Depends(get_current_user)):
    """Return the signed-in user's 20 most recent diagnostic runs."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT * FROM diagnostic_checks WHERE user_id = %s ORDER BY checked_at DESC LIMIT 20;",
                (current_user["id"],),
            )
            rows = cur.fetchall()
    return {"checks": rows}
