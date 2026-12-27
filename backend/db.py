"""Database connection helper for PostgreSQL using psycopg."""

import os
from pathlib import Path

from dotenv import load_dotenv
import psycopg
from psycopg.rows import dict_row

load_dotenv(Path(__file__).resolve().parent / ".env")


def get_dsn() -> str:
    """Build PostgreSQL connection string from environment variables."""
    host = os.getenv("DB_HOST", "127.0.0.1")
    port = os.getenv("DB_PORT", "5432")
    name = os.getenv("DB_NAME", "sre_console")
    user = os.getenv("DB_USER", "sre_admin")
    password = os.getenv("DB_PASSWORD", "sre_local_pass")
    return f"postgresql://{user}:{password}@{host}:{port}/{name}"


def get_connection() -> psycopg.Connection:
    """Open a PostgreSQL connection returning rows as dictionaries."""
    return psycopg.connect(get_dsn(), row_factory=dict_row)
