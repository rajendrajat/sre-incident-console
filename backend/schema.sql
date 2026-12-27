-- Core relational schema for NetOps & SRE Incident Console

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS diagnostic_checks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_url TEXT NOT NULL,
    overall_up BOOLEAN NOT NULL,
    dns_ms NUMERIC(10, 2) NOT NULL DEFAULT 0,
    tcp_ms NUMERIC(10, 2) NOT NULL DEFAULT 0,
    tls_ms NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cert_days_left NUMERIC(10, 1) NOT NULL DEFAULT -1,
    http_status INTEGER NOT NULL DEFAULT 0,
    http_ms NUMERIC(10, 2) NOT NULL DEFAULT 0,
    error_detail TEXT,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS incidents (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    aws_region VARCHAR(40) NOT NULL DEFAULT 'ap-south-1',
    resource_id VARCHAR(120),
    rca_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);
