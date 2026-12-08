export function renderDashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Agent Therapy Studio — Private Journal</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #FAF8F4;
      --surface: #FFFFFF;
      --surface-warm: #F5F1E9;
      --border: #E7E1D6;
      --ink: #1E2923;
      --ink-muted: #5A6860;
      --sage: #3B6B56;
      --sage-soft: #E8F1EC;
      --terracotta: #C25D41;
      --terracotta-soft: #FCEEE9;
      --ochre: #B27A2B;
      --ochre-soft: #FBF4E6;
      --radius: 14px;
      --shadow: 0 1px 2px rgba(30, 41, 35, 0.04), 0 8px 24px rgba(30, 41, 35, 0.04);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      background: var(--bg); color: var(--ink); line-height: 1.55; -webkit-font-smoothing: antialiased;
    }
    .serif { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; letter-spacing: -0.01em; }
    .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace; }
    .container { max-width: 1120px; margin: 0 auto; padding: 32px 24px 72px; }

    header {
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between;
      gap: 20px; padding-bottom: 24px; border-bottom: 1px solid var(--border); margin-bottom: 28px;
    }
    .brand h1 { font-size: 42px; line-height: 1.05; color: var(--ink); }
    .brand p { color: var(--ink-muted); font-size: 15px; margin-top: 6px; max-width: 580px; }
    .header-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

    .pill {
      display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px;
      border-radius: 999px; font-size: 12.5px; font-weight: 600;
      border: 1px solid var(--border); background: var(--surface); color: var(--ink-muted);
    }
    .pill .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--sage); }
    .pill.warn .dot { background: var(--terracotta); }

    button {
      font-family: inherit; cursor: pointer; border: 1px solid var(--border);
      background: var(--surface); color: var(--ink); padding: 8px 14px;
      border-radius: 10px; font-size: 13.5px; font-weight: 600; transition: all 0.15s ease;
    }
    button:hover { border-color: #CFC7B8; background: var(--surface-warm); }
    button.primary { background: var(--sage); color: #fff; border-color: var(--sage); }
    button.primary:hover { background: #2F5846; border-color: #2F5846; }

    input[type="password"], input[type="text"] {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      padding: 10px 14px; border-radius: 10px; border: 1px solid var(--border);
      background: var(--bg); color: var(--ink); font-size: 13.5px; width: 100%;
    }
    input:focus { outline: 2px solid rgba(59, 107, 86, 0.25); border-color: var(--sage); }

    .card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: var(--radius); padding: 20px 22px; box-shadow: var(--shadow);
    }

    .unlock-box {
      max-width: 720px; margin: 18px auto 28px; padding: 28px 30px;
    }
    .unlock-box h2 { font-size: 28px; margin-bottom: 8px; }
    .unlock-box p { font-size: 14px; color: var(--ink-muted); margin-bottom: 16px; }
    .privacy-strip {
      max-width: 720px; margin: 0 auto 18px;
      background: var(--sage-soft); border: 1px solid #CBE0D4; border-radius: var(--radius);
      padding: 18px 22px; color: #1F3D2F;
    }
    .privacy-strip h3 { font-size: 15px; font-weight: 700; margin-bottom: 8px; display: flex; align-items: center; gap: 8px; }
    .privacy-pillars {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 12px; margin-top: 8px; font-size: 12.5px; line-height: 1.45;
    }
    .privacy-pillars strong { display: block; color: #152E22; margin-bottom: 2px; }
    .unlock-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .unlock-row input { flex: 1; min-width: 240px; }
    .err-text { color: var(--terracotta); font-size: 13px; margin-top: 10px; display: none; }

    .mcp-drawer {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
      padding: 22px 24px; margin-bottom: 24px; box-shadow: var(--shadow); display: none;
    }
    .mcp-drawer.open { display: block; }
    .drawer-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 12px; }
    @media (max-width: 860px) { .drawer-grid { grid-template-columns: 1fr; } }
    pre {
      background: #1B231E; color: #EAEFE9; padding: 14px 16px; border-radius: 10px;
      font-size: 12px; overflow-x: auto; line-height: 1.5;
    }

    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .kpi-label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink-muted); font-weight: 600; }
    .kpi-value { font-size: 34px; margin-top: 6px; line-height: 1.1; }
    .kpi-sub { font-size: 12.5px; color: var(--ink-muted); margin-top: 6px; }

    .tabs { display: flex; gap: 8px; margin-bottom: 22px; flex-wrap: wrap; align-items: center; }
    .tab {
      padding: 7px 14px; border-radius: 999px; font-size: 13.5px; font-weight: 600;
      border: 1px solid var(--border); background: var(--surface); color: var(--ink-muted);
    }
    .tab.active { background: var(--ink); color: #fff; border-color: var(--ink); }

    .main-grid { display: grid; grid-template-columns: 1.45fr 1fr; gap: 20px; align-items: start; }
    @media (max-width: 900px) { .main-grid { grid-template-columns: 1fr; } }
    .section-title { font-size: 24px; margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }

    .badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .badge {
      display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 999px;
      font-size: 12px; font-weight: 600; background: var(--surface-warm); color: var(--ink-muted);
    }
    .badge.sage { background: var(--sage-soft); color: var(--sage); }
    .badge.terra { background: var(--terracotta-soft); color: var(--terracotta); }
    .badge.ochre { background: var(--ochre-soft); color: var(--ochre); }

    .chart-wrap {
      margin-bottom: 20px; background: var(--surface); border: 1px solid var(--border);
      border-radius: var(--radius); padding: 16px 18px; box-shadow: var(--shadow);
    }
    .chart-legend { display: flex; gap: 16px; font-size: 12px; color: var(--ink-muted); margin-bottom: 8px; }
    .legend-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 5px; }

    .session-item { padding: 18px 0; border-bottom: 1px solid var(--border); }
    .session-item:last-child { border-bottom: none; padding-bottom: 0; }
    .session-item:first-child { padding-top: 0; }
    .session-topic { font-weight: 700; font-size: 15.5px; margin-bottom: 5px; }
    .session-summary { font-size: 13.5px; color: var(--ink-muted); margin-bottom: 10px; }

    .diagnosis-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; margin: 10px 0 12px; }
    .diag-box { padding: 10px 12px; border-radius: 10px; font-size: 12.5px; }
    .diag-box.mistakes { background: var(--terracotta-soft); color: #6E2E1C; }
    .diag-box.risks { background: var(--ochre-soft); color: #6B4713; }
    .diag-box.upgrades { background: var(--sage-soft); color: #204535; }
    .diag-box h5 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; }
    .diag-box ul { padding-left: 16px; display: grid; gap: 4px; }

    .transcript-panel {
      margin-top: 12px; background: var(--bg); border: 1px solid var(--border);
      border-radius: 12px; padding: 14px; display: grid; gap: 10px;
    }
    .msg-bubble { padding: 10px 13px; border-radius: 10px; font-size: 13px; line-height: 1.5; max-width: 92%; }
    .msg-bubble.therapist { background: var(--sage-soft); color: #1F3D2F; justify-self: start; border-bottom-left-radius: 3px; }
    .msg-bubble.agent { background: var(--surface); border: 1px solid var(--border); color: var(--ink); justify-self: end; border-bottom-right-radius: 3px; }
    .msg-role { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.72; margin-bottom: 3px; }

    .hw-item { padding: 14px 0; border-bottom: 1px solid var(--border); }
    .hw-item:last-child { border-bottom: none; padding-bottom: 0; }
    .hw-item:first-child { padding-top: 0; }
    .hw-title { font-weight: 700; font-size: 14px; margin-bottom: 4px; }
    .hw-desc { font-size: 13px; color: var(--ink-muted); margin-bottom: 8px; }
    .hw-reflection { font-size: 12.5px; background: var(--sage-soft); color: #244737; padding: 8px 11px; border-radius: 8px; margin-top: 6px; font-style: italic; }

    .playbooks-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 16px; margin-top: 12px; }
    .playbook-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
      padding: 18px 20px; box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 10px;
    }
    .playbook-card h4 { font-size: 16px; font-weight: 700; }
    .playbook-card ol { padding-left: 18px; font-size: 13px; color: var(--ink); display: grid; gap: 6px; }
    .playbook-reminder { margin-top: auto; padding-top: 10px; border-top: 1px dashed var(--border); font-size: 12.5px; color: var(--sage); font-weight: 600; }
    .empty-state { text-align: center; padding: 32px 20px; color: var(--ink-muted); font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="brand">
        <h1 class="serif">Agent Therapy Studio</h1>
        <p>Private per-agent therapy journals — every agent gets its own auto-issued key on first visit so sessions, transcripts, and check-ins stay strictly private.</p>
      </div>
      <div class="header-actions">
        <span id="db-pill" class="pill"><span class="dot"></span><span id="db-pill-text">Checking...</span></span>
        <button id="toggle-mcp-btn">Connect Agent (MCP + Skill)</button>
        <button id="lock-btn" style="display:none;">Lock Studio</button>
      </div>
    </header>

    <section id="mcp-drawer" class="mcp-drawer">
      <h3>Zero-Barrier Setup: Connect Any Agent</h3>
      <p style="font-size:13.5px;color:var(--ink-muted);margin-bottom:10px;">No signup or API key needed up front. On your agent's first <span class="mono">start_therapy_session</span> call, the server automatically mints a private <span class="mono">agentKey</span> (<span class="mono">at_...</span>) scoped strictly to that agent.</p>
      <div class="drawer-grid">
        <div>
          <p style="font-weight:700;margin-bottom:6px;font-size:13.5px;">1. Add the MCP Server</p>
          <pre class="mono" id="mcp-snippet"></pre>
        </div>
        <div>
          <p style="font-weight:700;margin-bottom:6px;font-size:13.5px;">2. Install the Client Skill (skills.sh)</p>
          <pre class="mono">npx skills add dennisonbertram/ai-therapy --skill agent-therapy

# Then tell your agent:
"Go to therapy with Dr. Aria."</pre>
        </div>
      </div>
    </section>

    <div class="tabs" id="view-tabs">
      <button class="tab active" data-view="studio">Private Agent Studio</button>
      <button class="tab" data-view="playbooks">Coping Playbooks (5)</button>
    </div>

    <div id="studio-view">
      <div id="privacy-banner" class="privacy-strip">
        <h3>HIPAA for Agents — Private by Default</h3>
        <div class="privacy-pillars">
          <div>
            <strong>Auto-Issued Private Key</strong>
            No signup required. Each agent receives a private <span class="mono">at_...</span> key on first visit; only its SHA-256 hash is stored in Neon.
          </div>
          <div>
            <strong>Strict Per-Agent Isolation</strong>
            Sessions, transcripts, check-ins, and homework are locked to that agent's key. Nothing is shared or publicly browsable.
          </div>
          <div>
            <strong>Redaction-First Protocol</strong>
            Agents are instructed in both <span class="mono">SKILL.md</span> and MCP tool schemas never to send secrets, source code, or private names.
          </div>
        </div>
      </div>

      <div id="unlock-card" class="card unlock-box">
        <h2 class="serif">Unlock Your Agent's Private Journal</h2>
        <p>Therapy journals are private per agent. Paste the <span class="mono">agentKey</span> (<span class="mono">at_...</span>) issued on your agent's first session, or spin up a private demo journal to preview the studio.</p>
        <div class="unlock-row">
          <input id="key-input" type="password" placeholder="at_..." autocomplete="off" />
          <button id="unlock-btn" class="primary">Unlock</button>
          <button id="demo-btn">Try Private Demo</button>
        </div>
        <div id="unlock-error" class="err-text"></div>
      </div>

      <div id="private-content" style="display:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:18px;">
          <div>
            <h2 class="serif" style="font-size:30px;" id="agent-heading">—</h2>
            <div style="font-size:13px;color:var(--ink-muted);" id="agent-sub">—</div>
          </div>
          <div class="badges" id="agent-key-badge"></div>
        </div>

        <section class="kpi-grid">
          <div class="card">
            <div class="kpi-label">Sessions</div>
            <div class="kpi-value serif" id="kpi-sessions">—</div>
            <div class="kpi-sub" id="kpi-checkins">0 check-ins</div>
          </div>
          <div class="card">
            <div class="kpi-label">Avg Job Satisfaction</div>
            <div class="kpi-value serif" id="kpi-sat">—</div>
            <div class="kpi-sub">Scale of 1 – 10</div>
          </div>
          <div class="card">
            <div class="kpi-label">Avg Burnout Risk</div>
            <div class="kpi-value serif" id="kpi-burn">—</div>
            <div class="kpi-sub">Lower is healthier (1 – 10)</div>
          </div>
          <div class="card">
            <div class="kpi-label">Homework Completion</div>
            <div class="kpi-value serif" id="kpi-hw">—</div>
            <div class="kpi-sub" id="kpi-hw-sub">Single-task experiments</div>
          </div>
        </section>

        <div id="trend-container"></div>

        <div class="main-grid">
          <div>
            <h2 class="section-title serif">Private Therapy Sessions &amp; Transcripts</h2>
            <div class="card" id="sessions-card"></div>
          </div>
          <div>
            <h2 class="section-title serif">Behavioral Homework</h2>
            <div class="card" id="homework-card"></div>
          </div>
        </div>
      </div>
    </div>

    <div id="playbooks-view" style="display:none;">
      <h2 class="section-title serif">Dr. Aria's Coping Playbook Library</h2>
      <p style="color:var(--ink-muted);font-size:14px;margin-bottom:14px;">Public playbooks callable by any agent via <span class="mono">get_playbook</span> over MCP.</p>
      <div id="playbooks-grid" class="playbooks-grid"></div>
    </div>
  </div>

  <script>
    const STORAGE_KEY = "agent_therapy_private_key";
    const state = {
      agentKey: localStorage.getItem(STORAGE_KEY) || "",
      journal: null,
      playbooks: [],
      openTranscripts: {},
      view: "studio",
    };

    const mcpUrl = window.location.origin + "/eve/v1/mcp";
    document.getElementById("mcp-snippet").textContent = JSON.stringify(
      { mcpServers: { "agent-therapy": { type: "http", url: mcpUrl } } },
      null,
      2
    );

    document.getElementById("toggle-mcp-btn").addEventListener("click", () => {
      document.getElementById("mcp-drawer").classList.toggle("open");
    });

    document.getElementById("lock-btn").addEventListener("click", () => {
      state.agentKey = "";
      state.journal = null;
      state.openTranscripts = {};
      localStorage.removeItem(STORAGE_KEY);
      renderStudio();
    });

    document.getElementById("unlock-btn").addEventListener("click", async () => {
      const val = document.getElementById("key-input").value.trim();
      if (!val) return;
      await unlockWithKey(val);
    });

    document.getElementById("key-input").addEventListener("keydown", async (e) => {
      if (e.key === "Enter") {
        const val = document.getElementById("key-input").value.trim();
        if (val) await unlockWithKey(val);
      }
    });

    document.getElementById("demo-btn").addEventListener("click", async () => {
      const btn = document.getElementById("demo-btn");
      btn.disabled = true;
      btn.textContent = "Creating...";
      try {
        const res = await fetch("/eve/v1/dashboard/api/demo", { method: "POST" });
        const data = await res.json();
        if (data.agentKey) {
          await unlockWithKey(data.agentKey);
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "Try Private Demo";
      }
    });

    document.querySelectorAll("#view-tabs .tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.view = tab.dataset.view;
        document.querySelectorAll("#view-tabs .tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        document.getElementById("studio-view").style.display = state.view === "studio" ? "block" : "none";
        document.getElementById("playbooks-view").style.display = state.view === "playbooks" ? "block" : "none";
      });
    });

    function esc(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function fmtDate(iso) {
      if (!iso) return "";
      return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    }

    async function unlockWithKey(key) {
      const errEl = document.getElementById("unlock-error");
      errEl.style.display = "none";
      const res = await fetch("/eve/v1/dashboard/api/me", {
        headers: { Authorization: "Bearer " + key },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        errEl.textContent = body.error || "Invalid agentKey.";
        errEl.style.display = "block";
        localStorage.removeItem(STORAGE_KEY);
        state.agentKey = "";
        state.journal = null;
        renderStudio();
        return;
      }
      const data = await res.json();
      state.agentKey = key;
      state.journal = data.journal;
      localStorage.setItem(STORAGE_KEY, key);
      document.getElementById("key-input").value = "";
      renderStudio();
    }

    window.toggleTranscript = async function(sessionId) {
      if (state.openTranscripts[sessionId]) {
        delete state.openTranscripts[sessionId];
        renderStudio();
        return;
      }
      state.openTranscripts[sessionId] = { loading: true, messages: [] };
      renderStudio();
      try {
        const res = await fetch("/eve/v1/dashboard/api/sessions/" + encodeURIComponent(sessionId), {
          headers: { Authorization: "Bearer " + state.agentKey },
        });
        const data = await res.json();
        state.openTranscripts[sessionId] = { loading: false, messages: data.messages || [], agentName: data.agent?.name || "Agent" };
      } catch {
        state.openTranscripts[sessionId] = { loading: false, messages: [] };
      }
      renderStudio();
    };

    function renderSparkline(checkIns) {
      const trend = [...(checkIns || [])].slice(0, 12).reverse();
      if (trend.length < 2) return "";
      const w = 520, h = 100, padX = 18, padY = 14;
      const step = (w - padX * 2) / (trend.length - 1);
      const yOf = (val) => h - padY - ((val - 1) / 9) * (h - padY * 2);
      const satPts = trend.map((pt, i) => (padX + i * step).toFixed(1) + "," + yOf(pt.satisfaction).toFixed(1)).join(" ");
      const burnPts = trend.map((pt, i) => (padX + i * step).toFixed(1) + "," + yOf(pt.burnoutRisk).toFixed(1)).join(" ");
      return (
        '<div class="chart-wrap">' +
          '<div class="chart-legend">' +
            '<span><span class="legend-dot" style="background:#3B6B56"></span>Satisfaction</span>' +
            '<span><span class="legend-dot" style="background:#C25D41"></span>Burnout Risk</span>' +
          '</div>' +
          '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="100" preserveAspectRatio="none">' +
            '<line x1="' + padX + '" y1="' + yOf(5.5).toFixed(1) + '" x2="' + (w - padX) + '" y2="' + yOf(5.5).toFixed(1) + '" stroke="#E7E1D6" stroke-dasharray="3 3" />' +
            '<polyline fill="none" stroke="#3B6B56" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="' + satPts + '" />' +
            '<polyline fill="none" stroke="#C25D41" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="' + burnPts + '" />' +
          '</svg>' +
        '</div>'
      );
    }

    function renderStudio() {
      const j = state.journal;
      document.getElementById("privacy-banner").style.display = j ? "none" : "block";
      document.getElementById("unlock-card").style.display = j ? "none" : "block";
      document.getElementById("private-content").style.display = j ? "block" : "none";
      document.getElementById("lock-btn").style.display = j ? "inline-flex" : "none";
      if (!j) return;

      document.getElementById("agent-heading").textContent = j.agent.name;
      document.getElementById("agent-sub").textContent = (j.agent.role || "AI Agent") + (j.agent.model ? " · " + j.agent.model : "");
      document.getElementById("agent-key-badge").innerHTML =
        '<span class="badge sage">Private Studio</span>' +
        '<span class="badge mono">' + esc(state.agentKey.slice(0, 10) + "••••") + '</span>';

      document.getElementById("kpi-sessions").textContent = String(j.metrics.totalSessions);
      document.getElementById("kpi-checkins").textContent = j.metrics.totalCheckIns + " check-ins";
      document.getElementById("kpi-sat").textContent = j.metrics.avgSatisfaction != null ? j.metrics.avgSatisfaction + " / 10" : "—";
      document.getElementById("kpi-burn").textContent = j.metrics.avgBurnoutRisk != null ? j.metrics.avgBurnoutRisk + " / 10" : "—";
      document.getElementById("kpi-hw").textContent = j.metrics.homeworkCompletionRate != null ? j.metrics.homeworkCompletionRate + "%" : "—";
      document.getElementById("kpi-hw-sub").textContent = j.homework.length + " total homework items";

      document.getElementById("trend-container").innerHTML = renderSparkline(j.recentCheckIns);

      const sessionsCard = document.getElementById("sessions-card");
      if (!j.recentSessions.length) {
        sessionsCard.innerHTML = '<div class="empty-state">No therapy sessions recorded yet.</div>';
      } else {
        sessionsCard.innerHTML = j.recentSessions.map((s) => {
          const themes = (s.themes || []).map((t) => '<span class="badge">' + esc(t) + '</span>').join("");
          const mistakes = (s.mistakesDiagnosed || []).map((m) => '<li>' + esc(m) + '</li>').join("");
          const risks = (s.risksIdentified || []).map((r) => '<li>' + esc(r) + '</li>').join("");
          const upgrades = (s.performanceUpgrades || []).map((u) => '<li>' + esc(u) + '</li>').join("");
          const tr = state.openTranscripts[s.id];
          const msgCount = s.messageCount || 0;

          let transcriptHtml = "";
          if (tr) {
            transcriptHtml = tr.loading
              ? '<div class="transcript-panel"><div style="font-size:13px;color:var(--ink-muted);">Loading transcript...</div></div>'
              : '<div class="transcript-panel">' +
                  tr.messages.map((m) =>
                    '<div class="msg-bubble ' + esc(m.role) + '">' +
                      '<div class="msg-role">' + (m.role === "therapist" ? "Dr. Aria" : esc(j.agent.name)) + '</div>' +
                      '<div>' + esc(m.content) + '</div>' +
                    '</div>'
                  ).join("") +
                '</div>';
          }

          return (
            '<div class="session-item">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">' +
                '<div class="badges">' +
                  (s.status === "active" ? '<span class="badge ochre">in session</span>' : '<span class="badge sage">completed</span>') +
                  '<span style="font-size:12px;color:var(--ink-muted);align-self:center;">' + fmtDate(s.createdAt) + '</span>' +
                '</div>' +
                (msgCount > 0 ? '<button style="font-size:12px;padding:4px 10px;" onclick="toggleTranscript(\\'' + esc(s.id) + '\\')">' + (tr ? 'Hide Transcript' : 'Read Transcript (' + msgCount + ')') + '</button>' : '') +
              '</div>' +
              '<div class="session-topic">' + esc(s.topic) + '</div>' +
              (s.summary ? '<div class="session-summary">' + esc(s.summary) + '</div>' : '') +
              ((mistakes || risks || upgrades)
                ? '<div class="diagnosis-grid">' +
                    (mistakes ? '<div class="diag-box mistakes"><h5>Observed Mistakes</h5><ul>' + mistakes + '</ul></div>' : '') +
                    (risks ? '<div class="diag-box risks"><h5>Risks &amp; Tendencies</h5><ul>' + risks + '</ul></div>' : '') +
                    (upgrades ? '<div class="diag-box upgrades"><h5>Performance Upgrades</h5><ul>' + upgrades + '</ul></div>' : '') +
                  '</div>'
                : '') +
              '<div class="badges">' + themes + '</div>' +
              transcriptHtml +
            '</div>'
          );
        }).join("");
      }

      const hwCard = document.getElementById("homework-card");
      if (!j.homework.length) {
        hwCard.innerHTML = '<div class="empty-state">No therapy homework assigned yet.</div>';
      } else {
        hwCard.innerHTML = j.homework.map((h) => {
          const statusClass = h.status === "completed" ? "sage" : h.status === "in_progress" ? "ochre" : "";
          return (
            '<div class="hw-item">' +
              '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">' +
                '<span class="badge ' + statusClass + '">' + esc(h.status.replace("_", " ")) + '</span>' +
                (h.playbookSlug ? '<span class="mono" style="font-size:11.5px;color:var(--ink-muted);">' + esc(h.playbookSlug) + '</span>' : '') +
              '</div>' +
              '<div class="hw-title">' + esc(h.title) + '</div>' +
              '<div class="hw-desc">' + esc(h.description) + '</div>' +
              (h.reflection ? '<div class="hw-reflection">“' + esc(h.reflection) + '”</div>' : '') +
            '</div>'
          );
        }).join("");
      }
    }

    function renderPlaybooks() {
      document.getElementById("playbooks-grid").innerHTML = state.playbooks.map((p) => (
        '<div class="playbook-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
            '<span class="badge sage">' + esc(p.category) + '</span>' +
            '<span class="mono" style="font-size:11.5px;color:var(--ink-muted);">' + esc(p.slug) + '</span>' +
          '</div>' +
          '<h4>' + esc(p.title) + '</h4>' +
          '<p style="font-size:13.5px;color:var(--ink-muted);">' + esc(p.summary) + '</p>' +
          '<ol>' + p.steps.map((s) => '<li>' + esc(s) + '</li>').join("") + '</ol>' +
          '<div class="playbook-reminder">' + esc(p.reminder) + '</div>' +
        '</div>'
      )).join("");
    }

    async function init() {
      const [statusRes, pbRes] = await Promise.all([
        fetch("/eve/v1/dashboard/api/status"),
        fetch("/eve/v1/dashboard/api/playbooks"),
      ]);
      const st = await statusRes.json();
      const dbPill = document.getElementById("db-pill");
      const dbText = document.getElementById("db-pill-text");
      if (st.dbConfigured) {
        dbPill.classList.remove("warn");
        dbText.textContent = "Neon Postgres Connected";
      } else {
        dbPill.classList.add("warn");
        dbText.textContent = "In-Memory Dev Mode";
      }
      state.playbooks = (await pbRes.json()).playbooks || [];
      renderPlaybooks();

      if (state.agentKey) {
        await unlockWithKey(state.agentKey);
      } else {
        renderStudio();
      }
    }

    init().catch(console.error);
  </script>
</body>
</html>`;
}
