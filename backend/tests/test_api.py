"""Unit tests for authentication, Security Group risk scanner, probe service, and FastAPI routes."""

from pathlib import Path
import sys
from unittest.mock import patch

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import auth
import main
from services.aws_service import _evaluate_sg_risks
from services import probe_service


def test_password_hashing_and_jwt_roundtrip():
    hashed = auth.hash_password("SecurePass123!")
    assert hashed != "SecurePass123!"
    assert auth.verify_password("SecurePass123!", hashed) is True
    assert auth.verify_password("WrongPass", hashed) is False

    token = auth.create_access_token(42, "rajendra@example.com")
    assert isinstance(token, str) and len(token) > 20


def test_security_group_risk_scanner():
    sgs = [
        {
            "GroupId": "sg-open-ssh",
            "GroupName": "bad-sg",
            "IpPermissions": [
                {"IpProtocol": "tcp", "FromPort": 22, "ToPort": 22, "IpRanges": [{"CidrIp": "0.0.0.0/0"}]}
            ],
        },
        {
            "GroupId": "sg-locked-down",
            "GroupName": "good-sg",
            "IpPermissions": [
                {"IpProtocol": "tcp", "FromPort": 22, "ToPort": 22, "IpRanges": [{"CidrIp": "203.0.113.10/32"}]}
            ],
        },
    ]
    findings = _evaluate_sg_risks(sgs)
    assert len(findings) == 1
    assert findings[0]["group_id"] == "sg-open-ssh"
    assert findings[0]["service"] == "SSH"
    assert findings[0]["severity"] == "HIGH"


def test_probe_service_fail_fast_dns():
    with patch.object(probe_service, "check_dns", return_value=(False, None, 9.5, "NXDOMAIN")), \
         patch.object(probe_service, "check_tcp") as mock_tcp:
        res = probe_service.run_diagnostic_probe("https://broken.example.com")
    mock_tcp.assert_not_called()
    assert res["overall_up"] is False
    assert "DNS failed" in res["error_detail"]


def test_protected_routes_require_jwt():
    client = TestClient(main.app)
    resp = client.get("/api/incidents")
    assert resp.status_code in (401, 403)
