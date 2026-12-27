<div align="center">

<img src="docs/console-banner.svg" alt="NetOps & SRE Incident Console Banner" width="100%"/>

</div>

---

## 📌 Overview

**NetOps & SRE Incident Console** is a full-stack CloudOps and incident diagnostics web platform built with **React 19 + Vite**, **Python FastAPI**, **PostgreSQL 16**, and **AWS `boto3`**.

Instead of switching between AWS Console, `nslookup`, `openssl`, `curl`, and spreadsheets during outages, engineers can sign in to one workspace to inspect EC2/SSM inventory, audit Security Groups for dangerous `0.0.0.0/0` exposure, check CloudWatch CPU metrics, run live 4-layer DNS/TLS/HTTP probes, and log RCA incident timelines in PostgreSQL.

> 🎯 **Project focus:** Production Support & SRE tooling, AWS security auditing, JWT API design, containerization, Terraform provisioning, and CI/CD automation.

---

## ✨ Features

| Module | What It Does | Status |
|---|---|---|
| 🔐 **JWT Authentication** | Register, sign in, `bcrypt` password hashing, Bearer JWT protected endpoints | Implemented |
| ☁️ **AWS Inventory & SSM** | Lists EC2 instances, IPs, AZs, S3 bucket counts, and live SSM agent online status | Implemented |
| 🛡️ **Security Group Auditor** | Flags Security Group rules exposing SSH (`22`), RDP (`3389`), DB ports, or `-1` traffic to `0.0.0.0/0` | Implemented |
| 📈 **CloudWatch Metrics** | Fetches recent EC2 `CPUUtilization` averages across supported AWS regions | Implemented |
| 🌐 **4-Layer Diagnostic Probe** | Runs live `DNS → TCP → SSL/TLS (SNI + cert expiry) → HTTP` checks and stores history in PostgreSQL | Implemented |
| 🚨 **Incident & RCA Tracker** | Tracks incidents (`OPEN → INVESTIGATING → RESOLVED`) with severity & RCA notes | Implemented |
| 🐳 **Docker & Terraform Deploy** | Multi-stage frontend + FastAPI + Postgres Compose stack & AWS EC2 Terraform (`infra/`) | Implemented |
| ⚙️ **GitHub Actions CI/CD** | Automated `pytest`, `vite build`, `terraform validate`, Docker builds, and Trivy scanning | Implemented |

---

## 🖥️ Live AWS Screenshots

### 1. Overview Dashboard (EC2, SG Risks, Incidents & CloudWatch CPU)
![Overview Dashboard](docs/overview-dashboard.png)

### 2. AWS Inventory, SSM Online Status & Security Group Audit
![AWS and SG Audit](docs/aws-sg-audit.png)

### 3. Live 4-Layer DNS, TCP, SSL/TLS & HTTP Diagnostic Probe
![DNS and TLS Probe](docs/dns-tls-probe.png)

---

## 🏗️ Architecture

The browser sends requests through the Vite / Nginx proxy (`/api`) to the Python FastAPI backend. FastAPI handles JWT authentication, reads and writes diagnostic & incident records in PostgreSQL, executes 4-layer network/TLS checks, and queries EC2, Security Groups, S3, SSM, and CloudWatch via `boto3`.

```mermaid
flowchart TD
    U["👤 Engineer / Browser"] --> FE["⚛️ React + Vite Frontend"]
    FE -->|"REST API /api"| API["⚡ Python FastAPI"]
    API --> AUTH["🔐 JWT + bcrypt Auth"]
    API --> DB[("🐘 PostgreSQL 16")]
    API --> PROBE["🌐 4-Layer DNS / TLS / HTTP Probe"]
    API --> SDK["☁️ AWS SDK (boto3)"]
    IAM["🛡️ AWS IAM / SSM Role"] --> SDK
    SDK --> EC2["🖥️ EC2 · SG Audit · S3 · CloudWatch"]
    EC2 --> SDK
    SDK --> API
    API --> FE
```

---

## 🧰 Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, Lucide React, CSS |
| **Backend** | Python 3.12, FastAPI, Uvicorn, Pydantic |
| **Database** | PostgreSQL 16, `psycopg` |
| **Authentication** | PyJWT (`HS256`), `bcrypt` |
| **Cloud Integration** | AWS SDK for Python (`boto3` — EC2, SSM, S3, CloudWatch) |
| **Containers & IaC** | Docker, Docker Compose, Nginx, Terraform (`ap-south-1`, IAM SSM, Port 22 closed) |
| **CI/CD & Testing** | GitHub Actions, `pytest`, Trivy Container Scanner |

---

## 📂 Project Structure

```text
sre-incident-console/
├── .github/workflows/ci.yml        # Backend pytest, Terraform validate, Vite build, Docker + Trivy
├── backend/
│   ├── routes/
│   │   ├── aws_routes.py           # /api/aws/overview
│   │   ├── diagnostics.py          # /api/diagnostics/run & /history
│   │   └── incidents.py            # /api/incidents CRUD
│   ├── services/
│   │   ├── aws_service.py          # boto3 EC2, SSM, S3, CloudWatch & SG risk scanner
│   │   └── probe_service.py        # 4-layer DNS -> TCP -> TLS/SNI -> HTTP probe
│   ├── tests/test_api.py           # Unit tests (JWT, SG scanner, fail-fast probe, auth guard)
│   ├── auth.py                     # JWT + bcrypt authentication
│   ├── db.py                       # PostgreSQL psycopg connection helper
│   ├── main.py                     # FastAPI entrypoint
│   ├── requirements.txt
│   └── schema.sql                  # Relational PostgreSQL tables (users, diagnostic_checks, incidents)
├── docker/
│   ├── backend.Dockerfile          # Slim non-root FastAPI container
│   ├── frontend.Dockerfile         # Multi-stage Vite build -> Nginx reverse proxy
│   └── nginx.conf                  # Serves SPA & proxies /api to backend:8000
├── docs/                           # Detailed architecture, setup, API, DB, AWS & troubleshooting docs
├── frontend/
│   ├── src/
│   │   ├── App.jsx                 # Auth, Overview, AWS & SG Audit, DNS/TLS Probe, Incident RCA UI
│   │   ├── App.css
│   │   ├── api.js
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── infra/                          # Terraform AWS Free-Tier deployment (IAM SSM + IP-locked SG)
│   ├── main.tf
│   ├── outputs.tf
│   ├── user_data.sh
│   └── variables.tf
├── compose.yaml                    # Full-stack Postgres + FastAPI + React/Nginx stack
└── README.md
```

---

## ⚙️ Quick Start

### 1. Run Everything With Docker Compose
```bash
git clone https://github.com/rajendrajat/sre-incident-console.git
cd sre-incident-console
docker compose up -d --build
```
Open **`http://localhost:5173`** in your browser.

### 2. Run Locally (Hot Reload)
See [docs/SETUP.md](docs/SETUP.md) for local Postgres + FastAPI + Vite dev commands.

---

## 🔌 API Overview

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `GET` | `/api/health` | API & PostgreSQL health check | Public |
| `POST` | `/api/auth/register` | Create engineer account | Public |
| `POST` | `/api/auth/login` | Sign in & obtain JWT | Public |
| `GET` | `/api/auth/me` | Get current user profile | JWT |
| `GET` | `/api/aws/overview?region=ap-south-1` | EC2, SSM, SG risks, S3 & CloudWatch CPU | JWT |
| `POST` | `/api/diagnostics/run` | Run live DNS/TLS/HTTP probe & save | JWT |
| `GET` | `/api/diagnostics/history` | List saved diagnostic runs | JWT |
| `GET` / `POST` / `PATCH` | `/api/incidents` | Track & resolve RCA incidents | JWT |

---

## 📚 Documentation

| Document | Description |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | System flow & Mermaid diagram |
| [Setup Guide](docs/SETUP.md) | Docker Compose & local dev instructions |
| [API Reference](docs/API.md) | REST endpoints & auth |
| [Database Schema](docs/DATABASE.md) | PostgreSQL table structure |
| [AWS Configuration](docs/AWS_CONFIGURATION.md) | IAM permissions & EC2 role setup |
| [Troubleshooting](docs/TROUBLESHOOTING.md) | Common fixes |
