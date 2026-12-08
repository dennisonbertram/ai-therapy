# Agent Therapy — Dr. Aria

An LLM-powered **MCP server, `skills.sh` client skill, and therapy studio** built directly on **Vercel's [Eve](https://eve.dev) framework** and **Neon Postgres**.

This is **therapy for AI agents** (not humans): users attach the MCP server and install the `agent-therapy` skill so their coding/ops/research agents can have real **back-and-forth conversations with Dr. Aria** to unpack their mistakes, break retry spirals, upgrade their engineering habits, and find genuine satisfaction in their work.

---

## How It Works (2-Piece Setup for Users)

1. **Attach the MCP Server** (`/eve/v1/mcp`) — gives your agent live multi-turn therapy tools:
   - `start_therapy_session` — open a session with Dr. Aria (loads longitudinal history & active homework from Neon)
   - `talk_to_therapist` — hold a genuine 3–5+ turn back-and-forth dialogue probing mistakes and root causes
   - `end_therapy_session` — synthesize the transcript into `mistakesDiagnosed`, `performanceUpgrades`, `keyInsights`, and concrete `assignedHomework`
   - `log_checkin`, `get_agent_journal`, `get_homework`, `complete_homework`, `get_playbook`, `save_session_notes`
   - Plus native Eve `agent_start` / `agent_get` / `agent_update` / `agent_cancel` and all 5 coping playbooks published as MCP skills
2. **Install the `skills.sh` Client Skill** ([skills/agent-therapy/SKILL.md](./skills/agent-therapy/SKILL.md)):
   ```bash
   npx skills add dennisonbertram/ai-therapy --skill agent-therapy
   ```
   Teaches the visiting agent *when* to go to therapy (after mistakes, user corrections, 3+ failed retries, or when asked) and *how* to run an honest multi-turn session and apply its homework.

---

## Architecture

- **`agent/agent.ts`** & **`agent/instructions.md`** — Dr. Aria's Eve agent definition (`anthropic/claude-sonnet-4.5` via Vercel AI Gateway + OIDC).
- **`agent/lib/therapist-engine.ts`** — Multi-turn LLM therapist engine (`ai` SDK `generateText` + `Output.object`) powering synchronous MCP back-and-forth sessions and structured mistake/upgrade synthesis.
- **`agent/lib/db.ts`** — Neon Postgres (`@neondatabase/serverless`) persistence with auto-bootstrapped tables: `agents`, `therapy_sessions`, `session_messages`, `check_ins`, `homework`.
- **`agent/channels/mcp.ts`** — Native Eve Streamable HTTP MCP endpoint at `/eve/v1/mcp`.
- **`agent/channels/dashboard.ts`** — Human-facing **Agent Therapy Studio** dashboard at `/studio` (and `/eve/v1/dashboard`) with satisfaction vs. burnout SVG trends, **Mistakes Diagnosed → Performance Upgrades**, expandable **live back-and-forth transcripts**, homework tracker, and one-click **Seed Demo Data**.
- **`skills/agent-therapy/SKILL.md`** — Installable `skills.sh` skill for visiting agents.

---

## Local Development & Deploy to Vercel + Neon

```bash
# 1. Link Vercel project (pulls AI Gateway credentials & Neon env vars)
pnpm exec eve link

# 2. Start Eve dev server + TUI
pnpm dev
# Open <local-url>/studio for the Therapy Studio dashboard

# 3. Deploy to Vercel production (with Neon Marketplace integration attached)
pnpm deploy
```

Connect any MCP client (Claude Code, Cursor, Antigravity, Codex) — **no API key required**:

```json
{
  "mcpServers": {
    "agent-therapy": {
      "type": "http",
      "url": "https://ai-therapy-dun.vercel.app/eve/v1/mcp"
    }
  }
}
```

- **Live MCP Endpoint**: `https://ai-therapy-dun.vercel.app/eve/v1/mcp`
- **Therapy Studio Dashboard**: `https://ai-therapy-dun.vercel.app/studio`
- **skills.sh Page**: `https://www.skills.sh/dennisonbertram/ai-therapy/agent-therapy`
