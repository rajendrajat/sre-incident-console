"""API routes for tracking production incidents and RCA notes in PostgreSQL."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from auth import get_current_user
from db import get_connection

router = APIRouter(prefix="/api/incidents", tags=["incidents"])


class CreateIncidentRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    severity: str = Field(default="MEDIUM", pattern="^(LOW|MEDIUM|HIGH|CRITICAL)$")
    aws_region: str = Field(default="ap-south-1", max_length=40)
    resource_id: str | None = Field(default=None, max_length=120)
    rca_notes: str | None = None


class UpdateIncidentRequest(BaseModel):
    status: str = Field(pattern="^(OPEN|INVESTIGATING|RESOLVED)$")
    rca_notes: str | None = None


@router.get("")
def list_incidents(current_user: dict = Depends(get_current_user)):
    """List incidents and status counts for the signed-in user."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT * FROM incidents WHERE user_id = %s ORDER BY created_at DESC LIMIT 50;",
                (current_user["id"],),
            )
            rows = cur.fetchall()

    counts = {
        "open": sum(1 for r in rows if r["status"] == "OPEN"),
        "investigating": sum(1 for r in rows if r["status"] == "INVESTIGATING"),
        "resolved": sum(1 for r in rows if r["status"] == "RESOLVED"),
    }
    return {"incidents": rows, "counts": counts}


@router.post("", status_code=201)
def create_incident(body: CreateIncidentRequest, current_user: dict = Depends(get_current_user)):
    """Create a new incident record in PostgreSQL."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO incidents (user_id, title, severity, status, aws_region, resource_id, rca_notes)
                VALUES (%s, %s, %s, 'OPEN', %s, %s, %s)
                RETURNING *;
                """,
                (
                    current_user["id"],
                    body.title.strip(),
                    body.severity,
                    body.aws_region,
                    body.resource_id,
                    body.rca_notes,
                ),
            )
            row = cur.fetchone()
            conn.commit()
    return {"incident": row}


@router.patch("/{incident_id}")
def update_incident(
    incident_id: int,
    body: UpdateIncidentRequest,
    current_user: dict = Depends(get_current_user),
):
    """Update an incident's status and RCA notes."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE incidents
                SET status = %s,
                    rca_notes = COALESCE(%s, rca_notes),
                    resolved_at = CASE WHEN %s = 'RESOLVED' THEN NOW() ELSE NULL END
                WHERE id = %s AND user_id = %s
                RETURNING *;
                """,
                (body.status, body.rca_notes, body.status, incident_id, current_user["id"]),
            )
            row = cur.fetchone()
            conn.commit()
    if not row:
        raise HTTPException(status_code=404, detail="Incident not found")
    return {"incident": row}
