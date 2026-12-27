# REST API Reference

Base URL: `/api`

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| `GET` | `/api/health` | API & PostgreSQL connectivity check | Public |
| `POST` | `/api/auth/register` | Register a new engineer account | Public |
| `POST` | `/api/auth/login` | Sign in and obtain Bearer JWT | Public |
| `GET` | `/api/auth/me` | Return authenticated user profile | JWT |
| `GET` | `/api/aws/overview?region=ap-south-1` | EC2 inventory, SSM status, SG exposure audit, S3 count & CloudWatch CPU | JWT |
| `POST` | `/api/diagnostics/run` | Run live DNS -> TCP -> TLS/SNI -> HTTP probe & persist result | JWT |
| `GET` | `/api/diagnostics/history` | List 20 most recent diagnostic probe runs | JWT |
| `GET` | `/api/incidents` | List production incidents & status counts | JWT |
| `POST` | `/api/incidents` | Create an incident record with severity & RCA notes | JWT |
| `PATCH` | `/api/incidents/{id}` | Update incident status (`OPEN` -> `INVESTIGATING` -> `RESOLVED`) | JWT |
