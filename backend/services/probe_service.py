"""4-layer network, TLS certificate, and HTTP diagnostic service."""

import socket
import ssl
import time
from urllib.parse import urlparse

import requests


def check_dns(hostname: str) -> tuple[bool, str | None, float, str | None]:
    start = time.perf_counter()
    try:
        ip = socket.gethostbyname(hostname)
        return True, ip, round((time.perf_counter() - start) * 1000, 2), None
    except socket.gaierror as err:
        return False, None, round((time.perf_counter() - start) * 1000, 2), str(err)


def check_tcp(ip: str, port: int, timeout: float = 5.0) -> tuple[bool, float, str | None]:
    start = time.perf_counter()
    try:
        with socket.create_connection((ip, port), timeout=timeout):
            return True, round((time.perf_counter() - start) * 1000, 2), None
    except OSError as err:
        return False, round((time.perf_counter() - start) * 1000, 2), str(err)


def check_tls(hostname: str, ip: str, port: int, timeout: float = 5.0) -> tuple[bool, float, float, str | None]:
    ctx = ssl.create_default_context()
    start = time.perf_counter()
    try:
        with socket.create_connection((ip, port), timeout=timeout) as sock:
            with ctx.wrap_socket(sock, server_hostname=hostname) as tls_sock:
                latency = round((time.perf_counter() - start) * 1000, 2)
                cert = tls_sock.getpeercert()
                expiry = ssl.cert_time_to_seconds(cert["notAfter"])
                days_left = round((expiry - time.time()) / 86400, 1)
                return True, latency, days_left, None
    except (ssl.SSLError, OSError, KeyError, ValueError) as err:
        return False, round((time.perf_counter() - start) * 1000, 2), -1.0, str(err)


def check_http(url: str, timeout: float = 5.0) -> tuple[bool, int, float, str | None]:
    start = time.perf_counter()
    try:
        resp = requests.get(url, timeout=timeout)
        latency = round((time.perf_counter() - start) * 1000, 2)
        ok = 200 <= resp.status_code < 400
        return ok, resp.status_code, latency, None if ok else f"HTTP {resp.status_code}"
    except requests.RequestException as err:
        return False, 0, round((time.perf_counter() - start) * 1000, 2), str(err)


def run_diagnostic_probe(target_url: str) -> dict:
    """Execute DNS -> TCP -> TLS -> HTTP diagnostic checks for a target URL."""
    parsed = urlparse(target_url)
    hostname = parsed.hostname or ""
    port = parsed.port or (443 if parsed.scheme == "https" else 80)

    res = {
        "target_url": target_url,
        "overall_up": False,
        "dns_ms": 0.0,
        "tcp_ms": 0.0,
        "tls_ms": 0.0,
        "cert_days_left": -1.0,
        "http_status": 0,
        "http_ms": 0.0,
        "error_detail": None,
    }

    if not hostname:
        res["error_detail"] = "Invalid URL: missing hostname"
        return res

    dns_ok, ip, dns_ms, dns_err = check_dns(hostname)
    res["dns_ms"] = dns_ms
    if not dns_ok:
        res["error_detail"] = f"DNS failed: {dns_err}"
        return res

    tcp_ok, tcp_ms, tcp_err = check_tcp(ip, port)
    res["tcp_ms"] = tcp_ms
    if not tcp_ok:
        res["error_detail"] = f"TCP port {port} failed: {tcp_err}"
        return res

    if parsed.scheme == "https":
        tls_ok, tls_ms, days_left, tls_err = check_tls(hostname, ip, port)
        res["tls_ms"] = tls_ms
        res["cert_days_left"] = days_left
        if not tls_ok:
            res["error_detail"] = f"TLS failed: {tls_err}"
            return res

    http_ok, status_code, http_ms, http_err = check_http(target_url)
    res["http_status"] = status_code
    res["http_ms"] = http_ms
    res["overall_up"] = http_ok
    res["error_detail"] = http_err
    return res
