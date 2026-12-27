import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Cloud,
  Globe,
  LogOut,
  RefreshCw,
  Server,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import "./App.css";
import { apiRequest, getToken, setToken } from "./api";

function StatusBadge({ label, variant = "blue" }) {
  return <span className={`badge badge-${variant}`}>{label}</span>;
}

function AuthScreen({ onAuthSuccess }) {
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const path = mode === "register" ? "/auth/register" : "/auth/login";
      const payload = mode === "register" ? { full_name: fullName, email, password } : { email, password };
      const data = await apiRequest(path, { method: "POST", body: JSON.stringify(payload) });
      setToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="brand-row">
          <Terminal size={24} color="#38bdf8" />
          <span className="brand-title">NetOps &amp; SRE Console</span>
        </div>
        <p className="muted">AWS inventory, Security Group auditing, 4-layer TLS diagnostics &amp; RCA tracking.</p>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${mode === "login" ? "active" : ""}`}
            onClick={() => setMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === "register" ? "active" : ""}`}
            onClick={() => setMode("register")}
          >
            Create Account
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
          {mode === "register" && (
            <label className="field-label">
              Full Name
              <input
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Rajendra Jat"
                required
              />
            </label>
          )}
          <label className="field-label">
            Email
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rajendra@example.com"
              required
            />
          </label>
          <label className="field-label">
            Password
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              required
            />
          </label>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Please wait..." : mode === "register" ? "Create Account" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState("overview");
  const [region, setRegion] = useState("ap-south-1");

  const [awsData, setAwsData] = useState(null);
  const [diagHistory, setDiagHistory] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [incCounts, setIncCounts] = useState({ open: 0, investigating: 0, resolved: 0 });
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [probeUrl, setProbeUrl] = useState("https://github.com");
  const [incTitle, setIncTitle] = useState("");
  const [incSeverity, setIncSeverity] = useState("HIGH");
  const [incResource, setIncResource] = useState("");
  const [incNotes, setIncNotes] = useState("");

  async function loadAll(selectedRegion = region) {
    setBusy(true);
    setErrorMsg("");
    try {
      const [awsRes, diagRes, incRes] = await Promise.all([
        apiRequest(`/aws/overview?region=${encodeURIComponent(selectedRegion)}`),
        apiRequest("/diagnostics/history"),
        apiRequest("/incidents"),
      ]);
      setAwsData(awsRes);
      setDiagHistory(diagRes.checks || []);
      setIncidents(incRes.incidents || []);
      setIncCounts(incRes.counts || { open: 0, investigating: 0, resolved: 0 });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    async function bootstrap() {
      if (!getToken()) {
        setCheckingAuth(false);
        return;
      }
      try {
        const res = await apiRequest("/auth/me");
        setUser(res.user);
        await loadAll("ap-south-1");
      } catch {
        setToken("");
      } finally {
        setCheckingAuth(false);
      }
    }
    bootstrap();
  }, []);

  function handleLogout() {
    setToken("");
    setUser(null);
  }

  async function handleRegionChange(nextRegion) {
    setRegion(nextRegion);
    await loadAll(nextRegion);
  }

  async function handleRunProbe(e) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    try {
      await apiRequest("/diagnostics/run", {
        method: "POST",
        body: JSON.stringify({ target_url: probeUrl }),
      });
      const diagRes = await apiRequest("/diagnostics/history");
      setDiagHistory(diagRes.checks || []);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateIncident(e) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    try {
      await apiRequest("/incidents", {
        method: "POST",
        body: JSON.stringify({
          title: incTitle,
          severity: incSeverity,
          aws_region: region,
          resource_id: incResource || null,
          rca_notes: incNotes || null,
        }),
      });
      setIncTitle("");
      setIncResource("");
      setIncNotes("");
      const incRes = await apiRequest("/incidents");
      setIncidents(incRes.incidents || []);
      setIncCounts(incRes.counts || { open: 0, investigating: 0, resolved: 0 });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleIncidentStatus(id, nextStatus) {
    setBusy(true);
    try {
      await apiRequest(`/incidents/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      const incRes = await apiRequest("/incidents");
      setIncidents(incRes.incidents || []);
      setIncCounts(incRes.counts || { open: 0, investigating: 0, resolved: 0 });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (checkingAuth) {
    return <div className="auth-shell"><p className="muted">Loading console...</p></div>;
  }

  if (!user) {
    return (
      <AuthScreen
        onAuthSuccess={async (u) => {
          setUser(u);
          await loadAll("ap-south-1");
        }}
      />
    );
  }

  const ec2List = awsData?.ec2_instances || [];
  const sgRisks = awsData?.security_risks || [];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div>
          <div className="brand-row">
            <Terminal size={22} color="#38bdf8" />
            <span className="brand-title">SRE Console</span>
          </div>
          <p className="muted">{user.full_name}</p>

          <div className="nav-list">
            <button type="button" className={`nav-item ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}>
              <Activity size={17} /> Overview
            </button>
            <button type="button" className={`nav-item ${tab === "aws" ? "active" : ""}`} onClick={() => setTab("aws")}>
              <Cloud size={17} /> AWS &amp; SG Audit
            </button>
            <button type="button" className={`nav-item ${tab === "probe" ? "active" : ""}`} onClick={() => setTab("probe")}>
              <Globe size={17} /> DNS &amp; TLS Probe
            </button>
            <button type="button" className={`nav-item ${tab === "incidents" ? "active" : ""}`} onClick={() => setTab("incidents")}>
              <AlertTriangle size={17} /> Incident RCA Log
            </button>
          </div>
        </div>

        <button type="button" className="btn-ghost" onClick={handleLogout}>
          <LogOut size={15} /> Sign Out
        </button>
      </aside>

      <main className="main">
        <div className="topbar">
          <div>
            <h2>NetOps &amp; SRE Incident Console</h2>
            <p className="muted">Region: {region} &middot; PostgreSQL connected</p>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <select
              className="input"
              style={{ width: "170px" }}
              value={region}
              onChange={(e) => handleRegionChange(e.target.value)}
            >
              {(awsData?.supported_regions || ["ap-south-1", "ap-south-2", "us-east-1", "us-west-2", "eu-west-1"]).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <button type="button" className="btn-ghost" onClick={() => loadAll(region)} disabled={busy}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
        </div>

        {errorMsg && <div className="error-banner">{errorMsg}</div>}
        {awsData && !awsData.aws_connected && (
          <div className="error-banner">
            AWS warning ({region}): {awsData.error}
          </div>
        )}

        {tab === "overview" && (
          <>
            <div className="kpi-grid">
              <div className="card">
                <div className="kpi-label">EC2 Instances ({region})</div>
                <div className="kpi-val">{ec2List.length}</div>
              </div>
              <div className="card">
                <div className="kpi-label">Security Group Risks</div>
                <div className="kpi-val" style={{ color: sgRisks.length > 0 ? "#f87171" : "#4ade80" }}>
                  {sgRisks.length}
                </div>
              </div>
              <div className="card">
                <div className="kpi-label">Open / Active Incidents</div>
                <div className="kpi-val" style={{ color: incCounts.open + incCounts.investigating > 0 ? "#fbbf24" : "#4ade80" }}>
                  {incCounts.open + incCounts.investigating}
                </div>
              </div>
              <div className="card">
                <div className="kpi-label">S3 Buckets (Account)</div>
                <div className="kpi-val">{awsData?.s3_bucket_count ?? 0}</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="section-head">
                  <h3>Recent Network &amp; TLS Checks</h3>
                  <button type="button" className="btn-ghost" onClick={() => setTab("probe")}>Open Probe</button>
                </div>
                {diagHistory.length === 0 ? (
                  <p className="muted">No diagnostic checks run yet. Open DNS &amp; TLS Probe to test an endpoint.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead><tr><th>Target</th><th>Status</th><th>HTTP</th><th>Cert Days</th></tr></thead>
                      <tbody>
                        {diagHistory.slice(0, 5).map((c) => (
                          <tr key={c.id}>
                            <td>{c.target_url}</td>
                            <td><StatusBadge label={c.overall_up ? "UP" : "DOWN"} variant={c.overall_up ? "green" : "red"} /></td>
                            <td>{c.http_status || "-"}</td>
                            <td>{c.cert_days_left >= 0 ? `${c.cert_days_left}d` : "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="card">
                <div className="section-head">
                  <h3>CloudWatch CPU ({awsData?.cloudwatch_instance_id || "No Running EC2"})</h3>
                </div>
                {(awsData?.cloudwatch_cpu || []).length === 0 ? (
                  <p className="muted">No running EC2 CPU datapoints in the last hour for {region}.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead><tr><th>Time (UTC)</th><th>Avg CPU %</th></tr></thead>
                      <tbody>
                        {awsData.cloudwatch_cpu.slice(-6).map((pt, i) => (
                          <tr key={i}><td>{pt.timestamp}</td><td>{pt.cpu_avg}%</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {tab === "aws" && (
          <div className="form-stack" style={{ gap: "20px" }}>
            <div className="card">
              <div className="section-head">
                <h3><Server size={17} style={{ verticalAlign: "middle" }} /> EC2 Instances &amp; SSM Agent Status</h3>
                <span className="muted">S3 Buckets: {awsData?.s3_bucket_count ?? 0} | Security Groups: {awsData?.security_group_count ?? 0}</span>
              </div>
              {ec2List.length === 0 ? (
                <p className="muted">No EC2 instances found in {region}.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Instance ID</th><th>Name</th><th>Type</th><th>State</th><th>Public IP</th><th>Private IP</th><th>AZ</th><th>SSM</th></tr>
                    </thead>
                    <tbody>
                      {ec2List.map((inst) => (
                        <tr key={inst.instance_id}>
                          <td>{inst.instance_id}</td>
                          <td>{inst.name}</td>
                          <td>{inst.instance_type}</td>
                          <td><StatusBadge label={inst.state} variant={inst.state === "running" ? "green" : "amber"} /></td>
                          <td>{inst.public_ip}</td>
                          <td>{inst.private_ip}</td>
                          <td>{inst.az}</td>
                          <td><StatusBadge label={inst.ssm_online ? "Online" : "Offline"} variant={inst.ssm_online ? "green" : "red"} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <div className="section-head">
                <h3><ShieldAlert size={17} style={{ verticalAlign: "middle" }} /> Security Group Public Exposure Audit (0.0.0.0/0)</h3>
              </div>
              {sgRisks.length === 0 ? (
                <p className="muted">No risky public rules (SSH/RDP/DB/All Traffic) detected in {region}.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Severity</th><th>Security Group</th><th>Service</th><th>Port</th><th>Source</th></tr></thead>
                    <tbody>
                      {sgRisks.map((r, idx) => (
                        <tr key={idx}>
                          <td><StatusBadge label={r.severity} variant="red" /></td>
                          <td>{r.group_name} ({r.group_id})</td>
                          <td>{r.service}</td>
                          <td>{r.port}</td>
                          <td>{r.cidr}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "probe" && (
          <div className="card">
            <div className="section-head">
              <h3>Live 4-Layer Diagnostic Probe (DNS &rarr; TCP &rarr; TLS/SNI &rarr; HTTP)</h3>
            </div>
            <form className="inline-form" onSubmit={handleRunProbe}>
              <input
                className="input"
                style={{ flex: 1, minWidth: "260px" }}
                value={probeUrl}
                onChange={(e) => setProbeUrl(e.target.value)}
                placeholder="https://github.com"
                required
              />
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? "Probing..." : "Run Diagnostic Check"}
              </button>
            </form>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Target URL</th><th>Result</th><th>DNS</th><th>TCP</th><th>TLS</th><th>Cert Expiry</th><th>HTTP</th><th>Error</th></tr>
                </thead>
                <tbody>
                  {diagHistory.map((c) => (
                    <tr key={c.id}>
                      <td>{c.target_url}</td>
                      <td><StatusBadge label={c.overall_up ? "PASS" : "FAIL"} variant={c.overall_up ? "green" : "red"} /></td>
                      <td>{c.dns_ms} ms</td>
                      <td>{c.tcp_ms} ms</td>
                      <td>{c.tls_ms} ms</td>
                      <td>{c.cert_days_left >= 0 ? `${c.cert_days_left}d` : "-"}</td>
                      <td>{c.http_status || "-"} ({c.http_ms} ms)</td>
                      <td className="muted">{c.error_detail || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "incidents" && (
          <div className="form-stack" style={{ gap: "20px" }}>
            <div className="card">
              <h3 style={{ marginBottom: "12px" }}>Log New Production Incident &amp; RCA</h3>
              <form className="inline-form" onSubmit={handleCreateIncident}>
                <input
                  className="input"
                  style={{ flex: 2, minWidth: "220px" }}
                  value={incTitle}
                  onChange={(e) => setIncTitle(e.target.value)}
                  placeholder="e.g., TLS handshake timeout on /api/login"
                  required
                />
                <select className="input" style={{ width: "130px" }} value={incSeverity} onChange={(e) => setIncSeverity(e.target.value)}>
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
                <input
                  className="input"
                  style={{ width: "180px" }}
                  value={incResource}
                  onChange={(e) => setIncResource(e.target.value)}
                  placeholder="EC2 / SG / Domain"
                />
                <input
                  className="input"
                  style={{ flex: 2, minWidth: "220px" }}
                  value={incNotes}
                  onChange={(e) => setIncNotes(e.target.value)}
                  placeholder="Initial RCA findings..."
                />
                <button type="submit" className="btn-primary" disabled={busy}>Create Incident</button>
              </form>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: "12px" }}>Incident History ({incidents.length})</h3>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Title</th><th>Severity</th><th>Status</th><th>Resource</th><th>RCA Notes</th><th>Actions</th></tr></thead>
                  <tbody>
                    {incidents.map((inc) => (
                      <tr key={inc.id}>
                        <td>{inc.title}</td>
                        <td><StatusBadge label={inc.severity} variant={inc.severity === "CRITICAL" || inc.severity === "HIGH" ? "red" : "amber"} /></td>
                        <td><StatusBadge label={inc.status} variant={inc.status === "RESOLVED" ? "green" : inc.status === "INVESTIGATING" ? "amber" : "red"} /></td>
                        <td>{inc.resource_id || "-"}</td>
                        <td className="muted">{inc.rca_notes || "-"}</td>
                        <td style={{ display: "flex", gap: "6px" }}>
                          {inc.status !== "INVESTIGATING" && inc.status !== "RESOLVED" && (
                            <button type="button" className="btn-ghost" onClick={() => handleIncidentStatus(inc.id, "INVESTIGATING")}>Investigate</button>
                          )}
                          {inc.status !== "RESOLVED" && (
                            <button type="button" className="btn-ghost" onClick={() => handleIncidentStatus(inc.id, "RESOLVED")}>Resolve</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
