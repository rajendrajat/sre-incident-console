# Architecture

The browser communicates with the Nginx / Vite reverse proxy, which forwards `/api/*` requests to the Python FastAPI backend. FastAPI handles JWT authentication, reads and writes incident and diagnostic records in PostgreSQL, executes 4-layer network/TLS probes, and queries AWS EC2, SSM, Security Groups, S3, and CloudWatch via `boto3`.

```mermaid
flowchart TD
    U["👤 Engineer / Browser"] --> FE["⚛️ React 19 + Vite Frontend"]
    FE -->|"REST API /api"| API["⚡ Python FastAPI Backend"]
    API --> AUTH["🔐 JWT Auth + bcrypt"]
    API --> DB[("🐘 PostgreSQL 16")]
    API --> PROBE["🌐 4-Layer DNS / TCP / TLS / HTTP Probe"]
    API --> SDK["☁️ AWS SDK (boto3)"]
    IAM["🛡️ IAM Instance Role / CLI"] --> SDK
    SDK --> AWS["🖥️ EC2 · Security Groups · S3 · CloudWatch · SSM"]
    AWS --> SDK
    SDK --> API
    API --> FE
```
