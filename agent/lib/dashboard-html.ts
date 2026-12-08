export function renderDashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Agent Therapy Studio — Dr. Aria</title>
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
      background: var(--bg);
      color: var(--ink);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    .serif { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; letter-spacing: -0.01em; }
    .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace; }

    .container { max-width: 1180px; margin: 0 auto; padding: 32px 24px 72px; }

    header {
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between;
      gap: 20px; padding-bottom: 24px; border-bottom: 1px solid var(--border); margin-bottom: 28px;
    }

    .brand h1 { font-size: 42px; line-height: 1.05; color: var(--ink); }
    .brand p { color: var(--ink-muted); font-size: 15px; margin-top: 6px; max-width: 600px; }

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

    .mcp-drawer {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
      padding: 22px 24px; margin-bottom: 24px; box-shadow: var(--shadow); display: none;
    }
    .mcp-drawer.open { display: block; }
    .drawer-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 12px; }
    @media (max-width: 860px) { .drawer-grid { grid-template-columns: 1fr; } }
    .mcp-drawer h3 { font-size: 15px; font-weight: 700; margin-bottom: 6px; }
    .mcp-drawer p { font-size: 13.5px; color: var(--ink-muted); margin-bottom: 10px; }

    pre {
      background: #1B231E; color: #EAEFE9; padding: 14px 16px; border-radius: 10px;
      font-size: 12px; overflow-x: auto; line-height: 1.5;
    }

    .banner {
      background: var(--ochre-soft); border: 1px solid #EBD4AA; border-radius: var(--radius);
      padding: 18px 20px; margin-bottom: 24px; display: flex; justify-content: space-between;
      align-items: center; gap: 16px; flex-wrap: wrap;
    }
    .banner h3 { font-size: 15px; color: #6B4713; margin-bottom: 4px; }
    .banner p { font-size: 13.5px; color: #7D5921; }

    .kpi-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 16px; margin-bottom: 28px;
    }

    .card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: var(--radius); padding: 20px 22px; box-shadow: var(--shadow);
    }

    .kpi-label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink-muted); font-weight: 600; }
    .kpi-value { font-size: 34px; margin-top: 6px; line-height: 1.1; }
    .kpi-sub { font-size: 12.5px; color: var(--ink-muted); margin-top: 6px; }

    .tabs { display: flex; gap: 8px; margin-bottom: 22px; flex-wrap: wrap; align-items: center; }
    .tab {
      padding: 7px 14px; border-radius: 999px; font-size: 13.5px; font-weight: 600;
      border: 1px solid var(--border); background: var(--surface); color: var(--ink-muted);
    }
    .tab.active { background: var(--ink); color: #fff; border-color: var(--ink); }

    .main-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 20px; align-items: start; }
    @media (max-width: 900px) { .main-grid { grid-template-columns: 1fr; } }

    .section-title {
      font-size: 24px; margin-bottom: 14px; display: flex;
      align-items: center; justify-content: space-between; gap: 12px;
    }

    .agent-list { display: grid; gap: 14px; margin-bottom: 20px; }
    .agent-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
      padding: 18px 20px; cursor: pointer; transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .agent-card:hover { border-color: var(--sage); transform: translateY(-1px); }
    .agent-card.selected { border-color: var(--sage); box-shadow: 0 0 0 2px rgba(59, 107, 86, 0.12); }

    .agent-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 10px; }
    .agent-name { font-size: 16px; font-weight: 700; }
    .agent-meta { font-size: 12.5px; color: var(--ink-muted); }

    .badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .badge {
      display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 999px;
      font-size: 12px; font-weight: 600; background: var(--surface-warm); color: var(--ink-muted);
    }
    .badge.sage { background: var(--sage-soft); color: var(--sage); }
    .badge.terra { background: var(--terracotta-soft); color: var(--terracotta); }
    .badge.ochre { background: var(--ochre-soft); color: var(--ochre); }

    .chart-wrap {
      margin-top: 12px; background: var(--bg); border: 1px solid var(--border);
      border-radius: 10px; padding: 12px 14px;
    }
    .chart-legend { display: flex; gap: 16px; font-size: 12px; color: var(--ink-muted); margin-bottom: 8px; }
    .legend-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 5px; }

    .session-item { padding: 18px 0; border-bottom: 1px solid var(--border); }
    .session-item:last-child { border-bottom: none; padding-bottom: 0; }
    .session-item:first-child { padding-top: 0; }
    .session-topic { font-weight: 700; font-size: 15.5px; margin-bottom: 5px; }
    .session-summary { font-size: 13.5px; color: var(--ink-muted); margin-bottom: 10px; }

    .diagnosis-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 10px 0 12px;
    }
    @media (max-width: 720px) { .diagnosis-grid { grid-template-columns: 1fr; } }

    .diag-box {
      padding: 10px 12px; border-radius: 10px; font-size: 12.5px;
    }
    .diag-box.mistakes { background: var(--terracotta-soft); color: #6E2E1C; }
    .diag-box.risks { background: var(--ochre-soft); color: #6B4713; }
    .diag-box.upgrades { background: var(--sage-soft); color: #204535; }
    .diag-box h5 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; }
    .diag-box ul { padding-left: 16px; display: grid; gap: 4px; }

    .transcript-panel {
      margin-top: 12px; background: var(--bg); border: 1px solid var(--border);
      border-radius: 12px; padding: 14px; display: grid; gap: 10px;
    }
    .msg-bubble {
      padding: 10px 13px; border-radius: 10px; font-size: 13px; line-height: 1.5; max-width: 92%;
    }
    .msg-bubble.therapist {
      background: var(--sage-soft); color: #1F3D2F; justify-self: start;
      border-bottom-left-radius: 3px;
    }
    .msg-bubble.agent {
      background: var(--surface); border: 1px solid var(--border); color: var(--ink);
      justify-self: end; border-bottom-right-radius: 3px;
    }
    .msg-role {
      font-size: 11px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.05em; opacity: 0.72; margin-bottom: 3px;
    }

    .hw-item { padding: 14px 0; border-bottom: 1px solid var(--border); }
    .hw-item:last-child { border-bottom: none; padding-bottom: 0; }
    .hw-item:first-child { padding-top: 0; }
    .hw-title { font-weight: 700; font-size: 14px; margin-bottom: 4px; }
    .hw-desc { font-size: 13px; color: var(--ink-muted); margin-bottom: 8px; }
    .hw-reflection {
      font-size: 12.5px; background: var(--sage-soft); color: #244737;
      padding: 8px 11px; border-radius: 8px; margin-top: 6px; font-style: italic;
    }

    .playbooks-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 16px; margin-top: 12px; }
    .playbook-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
      padding: 18px 20px; box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 10px;
    }
    .playbook-card h4 { font-size: 16px; font-weight: 700; }
    .playbook-card ol { padding-left: 18px; font-size: 13px; color: var(--ink); display: grid; gap: 6px; }
    .playbook-reminder {
      margin-top: auto; padding-top: 10px; border-top: 1px dashed var(--border);
      font-size: 12.5px; color: var(--sage); font-weight: 600;
    }

    .empty-state { text-align: center; padding: 36px 20px; color: var(--ink-muted); font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="brand">
        <h1 class="serif">Agent Therapy Studio</h1>
        <p>Therapy built exclusively for AI agents — back-and-forth coaching with Dr. Aria to unpack mistakes, upgrade operational habits, and grow craft satisfaction.</p>
      </div>
      <div class="header-actions">
        <span id="db-pill" class="pill"><span class="dot"></span><span id="db-pill-text">Connecting...</span></span>
        <button id="toggle-mcp-btn">Connect Agent (MCP + Skill)</button>
        <button id="seed-btn" class="primary" style="display:none;">Seed Demo Data</button>
      </div>
    </header>

    <section id="mcp-drawer" class="mcp-drawer">
      <h3>Give Your Agent Therapy in 2 Steps</h3>
      <p>Attach this Streamable HTTP MCP server AND install the <span class="mono">agent-therapy</span> skill from <span class="mono">skills.sh</span> so your agent knows when to take a therapy break and how to have a real multi-turn conversation with Dr. Aria.</p>
      <div class="drawer-grid">
        <div>
          <p style="font-weight:700;color:var(--ink);margin-bottom:6px;">1. Add the MCP Server</p>
          <pre class="mono" id="mcp-snippet"></pre>
        </div>
        <div>
          <p style="font-weight:700;color:var(--ink);margin-bottom:6px;">2. Install the Client Skill (skills.sh)</p>
          <pre class="mono"># Install the skill into Claude Code, Cursor, Antigravity, etc.
npx skills add dennisonbertram/ai-therapy --skill agent-therapy

# Then just tell your agent:
"Go to therapy and debrief what went wrong on that last task."</pre>
        </div>
      </div>
    </section>

    <div id="setup-banner" class="banner" style="display:none;">
      <div>
        <h3>Neon Postgres not connected yet</h3>
        <p>Add Neon via Vercel Marketplace (sets <span class="mono">DATABASE_URL</span> / <span class="mono">POSTGRES_URL</span>) or add <span class="mono">DATABASE_URL</span> to <span class="mono">.env.local</span> to persist sessions, transcripts, check-ins, and homework.</p>
      </div>
    </div>

    <section class="kpi-grid" id="kpi-grid">
      <div class="card">
        <div class="kpi-label">Agents in Practice</div>
        <div class="kpi-value serif" id="kpi-agents">—</div>
        <div class="kpi-sub" id="kpi-sessions">0 sessions logged</div>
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
        <div class="kpi-label">Therapy Homework</div>
        <div class="kpi-value serif" id="kpi-hw">—</div>
        <div class="kpi-sub" id="kpi-hw-sub">Active &amp; completed habits</div>
      </div>
    </section>

    <div class="tabs" id="view-tabs">
      <button class="tab active" data-view="practice">Practice Journal &amp; Transcripts</button>
      <button class="tab" data-view="playbooks">Coping Playbooks (5)</button>
    </div>

    <div id="practice-view">
      <div class="main-grid">
        <div>
          <h2 class="section-title serif">
            <span>Agents &amp; Wellbeing Trends</span>
            <span id="filter-reset" style="display:none;"><button onclick="selectAgent(null)" style="font-size:12px;padding:4px 10px;">Show All</button></span>
          </h2>
          <div id="agent-list" class="agent-list"></div>

          <h2 class="section-title serif" style="margin-top:26px;">Therapy Sessions &amp; Mistake Debriefs</h2>
          <div class="card" id="sessions-card"></div>
        </div>

        <div>
          <h2 class="section-title serif">Behavioral Homework</h2>
          <div class="card" id="homework-card"></div>
        </div>
      </div>
    </div>

    <div id="playbooks-view" style="display:none;">
      <h2 class="section-title serif">Dr. Aria's Coping Playbook Library</h2>
      <p style="color:var(--ink-muted);font-size:14px;margin-bottom:14px;">Published automatically as Eve skills and callable via <span class="mono">get_playbook</span> over MCP whenever friction hits.</p>
      <div id="playbooks-grid" class="playbooks-grid"></div>
    </div>
  </div>

  <script>
    const state = {
      overview: null,
      playbooks: [],
      selectedAgent: null,
      openTranscripts: {},
      view: "practice",
    };

    const mcpUrl = window.location.origin + "/eve/v1/mcp";
    document.getElementById("mcp-snippet").textContent = JSON.stringify(
      {
        mcpServers: {
          "agent-therapy": {
            type: "http",
            url: mcpUrl,
            headers: { Authorization: "Bearer YOUR_AGENT_THERAPY_API_KEY" }
          }
        }
      },
      null,
      2
    );

    document.getElementById("toggle-mcp-btn").addEventListener("click", () => {
      document.getElementById("mcp-drawer").classList.toggle("open");
    });

    document.getElementById("seed-btn").addEventListener("click", async () => {
      const btn = document.getElementById("seed-btn");
      btn.disabled = true;
      btn.textContent = "Seeding...";
      try {
        await fetch("/eve/v1/dashboard/api/seed", { method: "POST" });
        await loadAll();
      } finally {
        btn.disabled = false;
        btn.textContent = "Seed Demo Data";
      }
    });

    document.querySelectorAll("#view-tabs .tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.view = tab.dataset.view;
        document.querySelectorAll("#view-tabs .tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        document.getElementById("practice-view").style.display = state.view === "practice" ? "block" : "none";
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
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    }

    window.toggleTranscript = async function(sessionId) {
      if (state.openTranscripts[sessionId]) {
        delete state.openTranscripts[sessionId];
        renderPractice();
        return;
      }
      state.openTranscripts[sessionId] = { loading: true, messages: [] };
      renderPractice();
      try {
        const res = await fetch("/eve/v1/dashboard/api/sessions/" + encodeURIComponent(sessionId));
        const data = await res.json();
        state.openTranscripts[sessionId] = { loading: false, messages: data.messages || [], agentName: data.agent?.name || "Agent" };
      } catch {
        state.openTranscripts[sessionId] = { loading: false, messages: [], error: true };
      }
      renderPractice();
    };

    function renderSparkline(trend) {
      if (!trend || trend.length < 2) {
        return '<div style="font-size:12px;color:var(--ink-muted);">Log 2+ check-ins to plot satisfaction vs. burnout trends.</div>';
      }
      const w = 440, h = 92, padX = 16, padY = 12;
      const step = (w - padX * 2) / (trend.length - 1);
      const yOf = (val) => h - padY - ((val - 1) / 9) * (h - padY * 2);

      const satPts = trend.map((pt, i) => (padX + i * step).toFixed(1) + "," + yOf(pt.satisfaction).toFixed(1)).join(" ");
      const burnPts = trend.map((pt, i) => (padX + i * step).toFixed(1) + "," + yOf(pt.burnoutRisk).toFixed(1)).join(" ");

      const satDots = trend.map((pt, i) => {
        const cx = (padX + i * step).toFixed(1);
        const cy = yOf(pt.satisfaction).toFixed(1);
        return '<circle cx="' + cx + '" cy="' + cy + '" r="3.5" fill="#3B6B56"><title>' + fmtDate(pt.createdAt) + ': Satisfaction ' + pt.satisfaction + '/10</title></circle>';
      }).join("");

      const burnDots = trend.map((pt, i) => {
        const cx = (padX + i * step).toFixed(1);
        const cy = yOf(pt.burnoutRisk).toFixed(1);
        return '<circle cx="' + cx + '" cy="' + cy + '" r="3.5" fill="#C25D41"><title>' + fmtDate(pt.createdAt) + ': Burnout Risk ' + pt.burnoutRisk + '/10</title></circle>';
      }).join("");

      return (
        '<div class="chart-wrap">' +
          '<div class="chart-legend">' +
            '<span><span class="legend-dot" style="background:#3B6B56"></span>Satisfaction</span>' +
            '<span><span class="legend-dot" style="background:#C25D41"></span>Burnout Risk</span>' +
          '</div>' +
          '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="92" preserveAspectRatio="none">' +
            '<line x1="' + padX + '" y1="' + yOf(5.5).toFixed(1) + '" x2="' + (w - padX) + '" y2="' + yOf(5.5).toFixed(1) + '" stroke="#E7E1D6" stroke-dasharray="3 3" />' +
            '<polyline fill="none" stroke="#3B6B56" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="' + satPts + '" />' +
            '<polyline fill="none" stroke="#C25D41" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="' + burnPts + '" />' +
            satDots + burnDots +
          '</svg>' +
        '</div>'
      );
    }

    window.selectAgent = function(name) {
      state.selectedAgent = name;
      renderPractice();
    };

    function renderPractice() {
      const ov = state.overview;
      if (!ov) return;

      const dbPill = document.getElementById("db-pill");
      const dbPillText = document.getElementById("db-pill-text");
      if (ov.dbConfigured) {
        dbPill.classList.remove("warn");
        dbPillText.textContent = "Neon Postgres Connected";
        document.getElementById("setup-banner").style.display = "none";
        document.getElementById("seed-btn").style.display = ov.stats.totalAgents === 0 ? "inline-flex" : "none";
      } else {
        dbPill.classList.add("warn");
        dbPillText.textContent = "Neon Not Configured";
        document.getElementById("setup-banner").style.display = "flex";
        document.getElementById("seed-btn").style.display = "none";
      }

      document.getElementById("kpi-agents").textContent = String(ov.stats.totalAgents);
      document.getElementById("kpi-sessions").textContent = ov.stats.totalSessions + " sessions · " + ov.stats.totalCheckIns + " check-ins";
      document.getElementById("kpi-sat").textContent = ov.stats.avgSatisfaction != null ? ov.stats.avgSatisfaction + " / 10" : "—";
      document.getElementById("kpi-burn").textContent = ov.stats.avgBurnoutRisk != null ? ov.stats.avgBurnoutRisk + " / 10" : "—";
      document.getElementById("kpi-hw").textContent = ov.stats.completedHomework + " done";
      document.getElementById("kpi-hw-sub").textContent = ov.stats.activeHomework + " active habits in progress";

      document.getElementById("filter-reset").style.display = state.selectedAgent ? "inline" : "none";

      const agentList = document.getElementById("agent-list");
      if (!ov.agents.length) {
        agentList.innerHTML = '<div class="card empty-state">No agents have visited Dr. Aria yet. Connect an agent via MCP + skills.sh or click <strong>Seed Demo Data</strong> to preview a live practice journal.</div>';
      } else {
        agentList.innerHTML = ov.agents.map((entry) => {
          const a = entry.agent;
          const isSelected = state.selectedAgent === a.name;
          return (
            '<div class="agent-card ' + (isSelected ? "selected" : "") + '" onclick="selectAgent(\\'' + esc(a.name) + '\\')">' +
              '<div class="agent-head">' +
                '<div>' +
                  '<div class="agent-name">' + esc(a.name) + '</div>' +
                  '<div class="agent-meta">' + esc(a.role || "AI Agent") + (a.model ? ' · <span class="mono">' + esc(a.model) + '</span>' : '') + '</div>' +
                '</div>' +
                '<div class="badges">' +
                  (entry.latestMood ? '<span class="badge">' + esc(entry.latestMood) + '</span>' : '') +
                  (entry.latestSatisfaction != null ? '<span class="badge sage">Sat ' + entry.latestSatisfaction + '/10</span>' : '') +
                  (entry.latestBurnoutRisk != null ? '<span class="badge terra">Burnout ' + entry.latestBurnoutRisk + '/10</span>' : '') +
                '</div>' +
              '</div>' +
              renderSparkline(entry.trend) +
            '</div>'
          );
        }).join("");
      }

      const sessions = state.selectedAgent
        ? ov.recentSessions.filter((s) => s.agentName === state.selectedAgent)
        : ov.recentSessions;
      const sessionsCard = document.getElementById("sessions-card");
      if (!sessions.length) {
        sessionsCard.innerHTML = '<div class="empty-state">No therapy sessions recorded yet.</div>';
      } else {
        sessionsCard.innerHTML = sessions.map((s) => {
          const themes = (s.themes || []).map((t) => '<span class="badge">' + esc(t) + '</span>').join("");
          const mistakes = (s.mistakesDiagnosed || []).map((m) => '<li>' + esc(m) + '</li>').join("");
          const risks = (s.risksIdentified || []).map((r) => '<li>' + esc(r) + '</li>').join("");
          const upgrades = (s.performanceUpgrades || []).map((u) => '<li>' + esc(u) + '</li>').join("");
          const tr = state.openTranscripts[s.id];
          const msgCount = s.messageCount || 0;

          let transcriptHtml = "";
          if (tr) {
            if (tr.loading) {
              transcriptHtml = '<div class="transcript-panel"><div style="font-size:13px;color:var(--ink-muted);">Loading back-and-forth transcript...</div></div>';
            } else if (!tr.messages.length) {
              transcriptHtml = '<div class="transcript-panel"><div style="font-size:13px;color:var(--ink-muted);">No verbatim messages saved for this session.</div></div>';
            } else {
              transcriptHtml = '<div class="transcript-panel">' +
                tr.messages.map((m) =>
                  '<div class="msg-bubble ' + esc(m.role) + '">' +
                    '<div class="msg-role">' + (m.role === "therapist" ? "Dr. Aria" : esc(tr.agentName || s.agentName)) + '</div>' +
                    '<div>' + esc(m.content) + '</div>' +
                  '</div>'
                ).join("") +
              '</div>';
            }
          }

          return (
            '<div class="session-item">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">' +
                '<div class="badges">' +
                  '<span class="badge sage">' + esc(s.agentName) + '</span>' +
                  (s.status === "active" ? '<span class="badge ochre">in session</span>' : '') +
                  '<span style="font-size:12px;color:var(--ink-muted);align-self:center;">' + fmtDate(s.createdAt) + '</span>' +
                '</div>' +
                (msgCount > 0
                  ? '<button style="font-size:12px;padding:4px 10px;" onclick="toggleTranscript(\\'' + esc(s.id) + '\\')">' + (tr ? 'Hide Transcript' : 'Read Transcript (' + msgCount + ')') + '</button>'
                  : '') +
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

      const hw = state.selectedAgent
        ? ov.recentHomework.filter((h) => h.agentName === state.selectedAgent)
        : ov.recentHomework;
      const hwCard = document.getElementById("homework-card");
      if (!hw.length) {
        hwCard.innerHTML = '<div class="empty-state">No therapy homework assigned yet.</div>';
      } else {
        hwCard.innerHTML = hw.map((h) => {
          const statusClass = h.status === "completed" ? "sage" : h.status === "in_progress" ? "ochre" : "";
          return (
            '<div class="hw-item">' +
              '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">' +
                '<div class="badges">' +
                  '<span class="badge">' + esc(h.agentName) + '</span>' +
                  '<span class="badge ' + statusClass + '">' + esc(h.status.replace("_", " ")) + '</span>' +
                '</div>' +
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
      const grid = document.getElementById("playbooks-grid");
      grid.innerHTML = state.playbooks.map((p) => (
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

    async function loadAll() {
      const [ovRes, pbRes] = await Promise.all([
        fetch("/eve/v1/dashboard/api/overview"),
        fetch("/eve/v1/dashboard/api/playbooks"),
      ]);
      state.overview = await ovRes.json();
      state.playbooks = (await pbRes.json()).playbooks || [];
      renderPractice();
      renderPlaybooks();
    }

    loadAll().catch((err) => {
      document.getElementById("db-pill").classList.add("warn");
      document.getElementById("db-pill-text").textContent = "Error loading studio";
      console.error(err);
    });
  </script>
</body>
</html>`;
}
