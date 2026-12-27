# Database Schema (PostgreSQL 16)

Schema is automatically initialized on first Docker Compose boot via `backend/schema.sql`.

| Table | Purpose | Key Columns |
|---|---|---|
| `users` | Registered console accounts | `id`, `full_name`, `email` (unique), `password_hash`, `created_at` |
| `diagnostic_checks` | Historical 4-layer network/TLS runs | `id`, `user_id` (FK), `target_url`, `overall_up`, `dns_ms`, `tcp_ms`, `tls_ms`, `cert_days_left`, `http_status`, `http_ms`, `error_detail`, `checked_at` |
| `incidents` | Production incidents & RCA notes | `id`, `user_id` (FK), `title`, `severity`, `status`, `aws_region`, `resource_id`, `rca_notes`, `created_at`, `resolved_at` |
