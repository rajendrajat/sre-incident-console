const API_BASE = "/api";

export function getToken() {
  return localStorage.getItem("sre_console_token") || "";
}

export function setToken(token) {
  if (token) {
    localStorage.setItem("sre_console_token", token);
  } else {
    localStorage.removeItem("sre_console_token");
  }
}

export async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data;
}
