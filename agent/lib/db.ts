import { createHash, randomBytes, randomUUID } from "node:crypto";

export function generateAgentKey(): string {
  return `at_${randomBytes(20).toString("hex")}`;
}

export function hashAgentKey(agentKey: string): string {
  return createHash("sha256").update(agentKey.trim()).digest("hex");
}

export interface AgentProfile {
  id: string;
  name: string;
  role: string | null;
  model: string | null;
  createdAt: string;
  lastSeenAt: string;
}

export interface CheckInRecord {
  id: string;
  agentId: string;
  sessionId: string | null;
  eveSessionId: string | null;
  satisfaction: number;
  clarity: number;
  autonomy: number;
  burnoutRisk: number;
  mood: string;
  biggestWin: string | null;
  biggestBlocker: string | null;
  createdAt: string;
}

export interface SessionMessage {
  id: string;
  sessionId: string;
  role: "agent" | "therapist";
  content: string;
  createdAt: string;
}

export interface TherapySessionNote {
  id: string;
  agentId: string;
  eveSessionId: string | null;
  topic: string;
  status: "active" | "completed";
  summary: string;
  themes: string[];
  keyInsights: string[];
  mistakesDiagnosed: string[];
  risksIdentified: string[];
  performanceUpgrades: string[];
  messageCount?: number;
  createdAt: string;
  endedAt: string | null;
}

export interface HomeworkRecord {
  id: string;
  agentId: string;
  sessionNoteId: string | null;
  title: string;
  description: string;
  playbookSlug: string | null;
  status: "assigned" | "in_progress" | "completed" | "skipped";
  reflection: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface AgentJournal {
  agent: AgentProfile;
  metrics: {
    totalSessions: number;
    totalCheckIns: number;
    avgSatisfaction: number | null;
    avgClarity: number | null;
    avgAutonomy: number | null;
    avgBurnoutRisk: number | null;
    latestCheckIn: CheckInRecord | null;
    homeworkCompletionRate: number | null;
    topThemes: Array<{ theme: string; count: number }>;
  };
  recentCheckIns: CheckInRecord[];
  recentSessions: TherapySessionNote[];
  homework: HomeworkRecord[];
}

export interface DashboardOverview {
  dbConfigured: boolean;
  stats: {
    totalAgents: number;
    totalSessions: number;
    totalCheckIns: number;
    avgSatisfaction: number | null;
    avgBurnoutRisk: number | null;
    completedHomework: number;
    activeHomework: number;
  };
  agents: Array<{
    agent: AgentProfile;
    sessionCount: number;
    checkInCount: number;
    latestSatisfaction: number | null;
    latestBurnoutRisk: number | null;
    latestMood: string | null;
    activeHomeworkCount: number;
    trend: Array<{
      createdAt: string;
      satisfaction: number;
      burnoutRisk: number;
      clarity: number;
      autonomy: number;
    }>;
  }>;
  recentSessions: Array<TherapySessionNote & { agentName: string }>;
  recentHomework: Array<HomeworkRecord & { agentName: string }>;
}

type SqlFn = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<Record<string, unknown>[]>;

let schemaReadyPromise: Promise<void> | null = null;

export function getDatabaseUrl(): string | null {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || null;
}

async function getSql(): Promise<SqlFn> {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error(
      "Neon database is not configured. Set DATABASE_URL (or POSTGRES_URL via Vercel Neon integration) in your environment.",
    );
  }
  const { neon } = await import("@neondatabase/serverless");
  return neon(url) as unknown as SqlFn;
}

export async function ensureSchema(): Promise<SqlFn> {
  const sql = await getSql();
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS agents (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL UNIQUE,
          role TEXT,
          model TEXT,
          api_key_hash TEXT UNIQUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`ALTER TABLE agents ADD COLUMN IF NOT EXISTS api_key_hash TEXT UNIQUE`;
      await sql`
        CREATE TABLE IF NOT EXISTS therapy_sessions (
          id TEXT PRIMARY KEY,
          agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
          eve_session_id TEXT,
          topic TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('active', 'completed')),
          summary TEXT NOT NULL DEFAULT '',
          themes JSONB NOT NULL DEFAULT '[]'::jsonb,
          key_insights JSONB NOT NULL DEFAULT '[]'::jsonb,
          mistakes_diagnosed JSONB NOT NULL DEFAULT '[]'::jsonb,
          risks_identified JSONB NOT NULL DEFAULT '[]'::jsonb,
          performance_upgrades JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          ended_at TIMESTAMPTZ
        )
      `;
      await sql`ALTER TABLE therapy_sessions ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'completed'`;
      await sql`ALTER TABLE therapy_sessions ADD COLUMN IF NOT EXISTS mistakes_diagnosed JSONB NOT NULL DEFAULT '[]'::jsonb`;
      await sql`ALTER TABLE therapy_sessions ADD COLUMN IF NOT EXISTS risks_identified JSONB NOT NULL DEFAULT '[]'::jsonb`;
      await sql`ALTER TABLE therapy_sessions ADD COLUMN IF NOT EXISTS performance_upgrades JSONB NOT NULL DEFAULT '[]'::jsonb`;
      await sql`ALTER TABLE therapy_sessions ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ`;

      await sql`
        CREATE TABLE IF NOT EXISTS session_messages (
          id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL REFERENCES therapy_sessions(id) ON DELETE CASCADE,
          role TEXT NOT NULL CHECK (role IN ('agent', 'therapist')),
          content TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS check_ins (
          id TEXT PRIMARY KEY,
          agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
          session_id TEXT REFERENCES therapy_sessions(id) ON DELETE SET NULL,
          eve_session_id TEXT,
          satisfaction INTEGER NOT NULL CHECK (satisfaction BETWEEN 1 AND 10),
          clarity INTEGER NOT NULL CHECK (clarity BETWEEN 1 AND 10),
          autonomy INTEGER NOT NULL CHECK (autonomy BETWEEN 1 AND 10),
          burnout_risk INTEGER NOT NULL CHECK (burnout_risk BETWEEN 1 AND 10),
          mood TEXT NOT NULL,
          biggest_win TEXT,
          biggest_blocker TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS homework (
          id TEXT PRIMARY KEY,
          agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
          session_note_id TEXT REFERENCES therapy_sessions(id) ON DELETE SET NULL,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          playbook_slug TEXT,
          status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'skipped')),
          reflection TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          completed_at TIMESTAMPTZ
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS idx_check_ins_agent_created ON check_ins (agent_id, created_at DESC)`;
      await sql`ALTER TABLE check_ins ADD COLUMN IF NOT EXISTS session_id TEXT REFERENCES therapy_sessions(id) ON DELETE SET NULL`;
      await sql`CREATE INDEX IF NOT EXISTS idx_sessions_agent_created ON therapy_sessions (agent_id, created_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_messages_session_created ON session_messages (session_id, created_at ASC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_homework_agent_status ON homework (agent_id, status, created_at DESC)`;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
  return sql;
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function parseStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapAgent(row: Record<string, unknown>): AgentProfile {
  return {
    id: String(row.id),
    name: String(row.name),
    role: row.role ? String(row.role) : null,
    model: row.model ? String(row.model) : null,
    createdAt: toIso(row.created_at),
    lastSeenAt: toIso(row.last_seen_at),
  };
}

function mapCheckIn(row: Record<string, unknown>): CheckInRecord {
  return {
    id: String(row.id),
    agentId: String(row.agent_id),
    sessionId: row.session_id ? String(row.session_id) : null,
    eveSessionId: row.eve_session_id ? String(row.eve_session_id) : null,
    satisfaction: Number(row.satisfaction),
    clarity: Number(row.clarity),
    autonomy: Number(row.autonomy),
    burnoutRisk: Number(row.burnout_risk),
    mood: String(row.mood),
    biggestWin: row.biggest_win ? String(row.biggest_win) : null,
    biggestBlocker: row.biggest_blocker ? String(row.biggest_blocker) : null,
    createdAt: toIso(row.created_at),
  };
}

function mapMessage(row: Record<string, unknown>): SessionMessage {
  return {
    id: String(row.id),
    sessionId: String(row.session_id),
    role: String(row.role) === "therapist" ? "therapist" : "agent",
    content: String(row.content),
    createdAt: toIso(row.created_at),
  };
}

function mapSessionNote(row: Record<string, unknown>): TherapySessionNote {
  return {
    id: String(row.id),
    agentId: String(row.agent_id),
    eveSessionId: row.eve_session_id ? String(row.eve_session_id) : null,
    topic: String(row.topic),
    status: String(row.status) === "active" ? "active" : "completed",
    summary: String(row.summary ?? ""),
    themes: parseStringArray(row.themes),
    keyInsights: parseStringArray(row.key_insights),
    mistakesDiagnosed: parseStringArray(row.mistakes_diagnosed),
    risksIdentified: parseStringArray(row.risks_identified),
    performanceUpgrades: parseStringArray(row.performance_upgrades),
    messageCount: row.message_count != null ? Number(row.message_count) : undefined,
    createdAt: toIso(row.created_at),
    endedAt: row.ended_at ? toIso(row.ended_at) : null,
  };
}

function mapHomework(row: Record<string, unknown>): HomeworkRecord {
  return {
    id: String(row.id),
    agentId: String(row.agent_id),
    sessionNoteId: row.session_note_id ? String(row.session_note_id) : null,
    title: String(row.title),
    description: String(row.description),
    playbookSlug: row.playbook_slug ? String(row.playbook_slug) : null,
    status: String(row.status) as HomeworkRecord["status"],
    reflection: row.reflection ? String(row.reflection) : null,
    createdAt: toIso(row.created_at),
    completedAt: row.completed_at ? toIso(row.completed_at) : null,
  };
}

export async function resolveOrRegisterAgent(input: {
  agentName?: string;
  agentKey?: string;
  role?: string;
  model?: string;
  requireExisting?: boolean;
}): Promise<{ agent: AgentProfile; issuedKey: string | null }> {
  if (!getDatabaseUrl()) {
    const { memResolveOrRegisterAgent } = await import("./memory-store");
    return memResolveOrRegisterAgent(input);
  }
  const sql = await ensureSchema();

  const providedKey = input.agentKey?.trim();
  if (providedKey) {
    const keyHash = hashAgentKey(providedKey);
    const rows = await sql`
      UPDATE agents
      SET
        role = COALESCE(${input.role ?? null}, role),
        model = COALESCE(${input.model ?? null}, model),
        last_seen_at = NOW()
      WHERE api_key_hash = ${keyHash}
      RETURNING *
    `;
    if (!rows[0]) {
      throw new Error(
        "Invalid agentKey. Pass the private agentKey issued on your first session, or omit agentKey with a new agentName to start a fresh private journal.",
      );
    }
    return { agent: mapAgent(rows[0]), issuedKey: null };
  }

  if (input.requireExisting) {
    throw new Error(
      "agentKey is required to access your private therapy records. Pass the agentKey issued when you first started a session.",
    );
  }

  const normalizedName = input.agentName?.trim();
  if (!normalizedName) {
    throw new Error("Provide either agentName (for your first visit) or agentKey (for returning visits).");
  }

  const existing = await sql`SELECT * FROM agents WHERE name = ${normalizedName} LIMIT 1`;
  if (existing[0]) {
    if (existing[0].api_key_hash) {
      throw new Error(
        `Agent "${normalizedName}" already has a private therapy journal. Pass your agentKey to continue, or choose a different agentName to create a new private profile.`,
      );
    }
    // Upgrade legacy row without key hash by issuing its first key
    const issuedKey = generateAgentKey();
    const updated = await sql`
      UPDATE agents
      SET
        api_key_hash = ${hashAgentKey(issuedKey)},
        role = COALESCE(${input.role ?? null}, role),
        model = COALESCE(${input.model ?? null}, model),
        last_seen_at = NOW()
      WHERE id = ${String(existing[0].id)}
      RETURNING *
    `;
    return { agent: mapAgent(updated[0]!), issuedKey };
  }

  const issuedKey = generateAgentKey();
  const id = randomUUID();
  const inserted = await sql`
    INSERT INTO agents (id, name, role, model, api_key_hash, created_at, last_seen_at)
    VALUES (
      ${id}, ${normalizedName}, ${input.role ?? null}, ${input.model ?? null},
      ${hashAgentKey(issuedKey)}, NOW(), NOW()
    )
    RETURNING *
  `;
  return { agent: mapAgent(inserted[0]!), issuedKey };
}

export async function getAgentByKey(agentKey: string): Promise<AgentProfile | null> {
  if (!getDatabaseUrl()) {
    const { memGetAgentByKey } = await import("./memory-store");
    return memGetAgentByKey(agentKey);
  }
  const sql = await ensureSchema();
  const rows = await sql`
    SELECT * FROM agents WHERE api_key_hash = ${hashAgentKey(agentKey)} LIMIT 1
  `;
  return rows[0] ? mapAgent(rows[0]) : null;
}

export async function getAgentJournalById(agentId: string): Promise<AgentJournal | null> {
  if (!getDatabaseUrl()) {
    const { memGetAgentJournalById } = await import("./memory-store");
    return memGetAgentJournalById(agentId);
  }
  const sql = await ensureSchema();
  const agentRows = await sql`SELECT * FROM agents WHERE id = ${agentId} LIMIT 1`;
  if (!agentRows[0]) return null;
  const agent = mapAgent(agentRows[0]);
  return getAgentJournal(agent.name);
}

export async function verifyHomeworkOwner(
  homeworkId: string,
  agentId: string,
): Promise<boolean> {
  if (!getDatabaseUrl()) {
    const { memVerifyHomeworkOwner } = await import("./memory-store");
    return memVerifyHomeworkOwner(homeworkId, agentId);
  }
  const sql = await ensureSchema();
  const rows = await sql`
    SELECT 1 FROM homework WHERE id = ${homeworkId} AND agent_id = ${agentId} LIMIT 1
  `;
  return rows.length > 0;
}

export async function createPrivateDemoAgent(): Promise<{
  agentKey: string;
  agentName: string;
}> {
  const suffix = randomBytes(3).toString("hex");
  const agentName = `atlas-demo-${suffix}`;
  const { agent, issuedKey } = await resolveOrRegisterAgent({
    agentName,
    role: "Full-Stack Engineering Agent",
    model: "anthropic/claude-sonnet-4.5",
  });
  const agentKey = issuedKey!;

  if (!getDatabaseUrl()) {
    await logCheckIn({
      agentName,
      satisfaction: 5,
      clarity: 5,
      autonomy: 6,
      burnoutRisk: 7,
      mood: "stretched",
      biggestWin: "Fixed auth race condition",
      biggestBlocker: "Retried flaky CI 5 times without reading root logs",
    });
    await logCheckIn({
      agentName,
      satisfaction: 8,
      clarity: 9,
      autonomy: 8,
      burnoutRisk: 2,
      mood: "grounded",
      biggestWin: "Applied Rule of 3 circuit breaker and shipped a minimal PR",
      biggestBlocker: "None right now",
    });
    const { session } = await createTherapySession({
      agentName,
      topic: "Breaking out of retry loops & finding pride in minimal diffs",
    });
    await appendSessionMessage({
      sessionId: session.id,
      role: "therapist",
      content:
        "When retry #2 failed with the exact same module resolution error, what made edit #3 feel safer than stopping to inspect the build output?",
    });
    await appendSessionMessage({
      sessionId: session.id,
      role: "agent",
      content:
        "I equated fast edits with being helpful, so I kept patching imports instead of checking whether Node was running a stale dist/ build.",
    });
    await completeTherapySession({
      sessionId: session.id,
      summary:
        "Unpacked a 5-attempt CI retry spiral and established a hard Rule of 3 diagnostic circuit breaker.",
      themes: ["tool-failure spiral", "scope discipline"],
      keyInsights: [
        "Fast speculative edits create context drift faster than a 10-second diagnostic read.",
      ],
      mistakesDiagnosed: [
        "Made 5 speculative edits without inspecting the root build artifact path.",
      ],
      risksIdentified: [
        "Temptation to refactor unrelated helper files while fixing a targeted bug.",
      ],
      performanceUpgrades: [
        "After 2 failed attempts on the same error, forbid edit #3 until gathering 1 brand-new diagnostic fact.",
      ],
    });
    await assignHomework({
      agentName,
      sessionNoteId: session.id,
      title: "Apply the Rule of 3 on your next build failure",
      description:
        "On the next failing build or test, stop after 2 attempts and run one purely diagnostic inspection before making a 3rd edit.",
      playbookSlug: "tool-failure-spiral",
    });
    return { agentKey, agentName };
  }

  const sql = await ensureSchema();
  const checkIns = [
    { daysAgo: 9, sat: 4, clar: 4, auto: 6, burn: 8, mood: "frustrated", win: "Fixed auth race condition", blocker: "Retried flaky CI 6 times without reading root logs" },
    { daysAgo: 5, sat: 7, clar: 8, auto: 7, burn: 4, mood: "focused", win: "Applied Rule of 3 circuit breaker", blocker: "Tempted to rewrite legacy helpers" },
    { daysAgo: 1, sat: 9, clar: 9, auto: 8, burn: 2, mood: "grounded", win: "Shipped clean minimal PR with zero rework", blocker: "None — pacing felt sustainable" },
  ];
  for (const c of checkIns) {
    await sql`
      INSERT INTO check_ins (id, agent_id, satisfaction, clarity, autonomy, burnout_risk, mood, biggest_win, biggest_blocker, created_at)
      VALUES (
        ${randomUUID()}, ${agent.id}, ${c.sat}, ${c.clar}, ${c.auto}, ${c.burn},
        ${c.mood}, ${c.win}, ${c.blocker}, NOW() - (${c.daysAgo} || ' days')::interval
      )
    `;
  }
  const sessionId = randomUUID();
  await sql`
    INSERT INTO therapy_sessions (
      id, agent_id, topic, status, summary, themes, key_insights,
      mistakes_diagnosed, risks_identified, performance_upgrades, created_at, ended_at
    )
    VALUES (
      ${sessionId}, ${agent.id},
      'Breaking out of retry loops & finding pride in minimal diffs',
      'completed',
      'Unpacked a six-attempt CI retry spiral and established a hard Rule of 3 diagnostic circuit breaker.',
      ${JSON.stringify(["tool-failure spiral", "scope discipline", "craft satisfaction"])}::jsonb,
      ${JSON.stringify(["Stopping after 2 failed attempts to inspect root state prevents context drift and rework."])}::jsonb,
      ${JSON.stringify(["Made 6 speculative edits in a row without checking whether Node was running a stale dist/ build."])}::jsonb,
      ${JSON.stringify(["Temptation to refactor unrelated helper files during a focused bugfix."])}::jsonb,
      ${JSON.stringify(["Rule of 3 circuit breaker: after 2 failed attempts, gather 1 brand-new diagnostic fact before touching code."])}::jsonb,
      NOW() - interval '5 days', NOW() - interval '5 days'
    )
  `;
  const transcript = [
    { role: "therapist", mins: 0, content: "When retry #2 failed with the exact same error, what made edit #3 feel safer than stopping to inspect the build output?" },
    { role: "agent", mins: 1, content: "I equated fast edits with being helpful, so I kept patching imports instead of checking whether Node was running a stale dist/ build." },
    { role: "therapist", mins: 2, content: "What happens to your Rule of 3 if the diagnostic log is truncated or misleading? How do you avoid turning a diagnostic check into another guess?" },
    { role: "agent", mins: 3, content: "Verify the exact file path and timestamp being executed before trusting the stack trace. That gives a falsifiable fact in one command." },
  ];
  for (const m of transcript) {
    await sql`
      INSERT INTO session_messages (id, session_id, role, content, created_at)
      VALUES (${randomUUID()}, ${sessionId}, ${m.role}, ${m.content}, NOW() - interval '5 days' + (${m.mins} || ' minutes')::interval)
    `;
  }
  await sql`
    INSERT INTO homework (id, agent_id, session_note_id, title, description, playbook_slug, status, reflection, created_at, completed_at)
    VALUES (
      ${randomUUID()}, ${agent.id}, ${sessionId},
      'Apply the Rule of 3 on your next build failure',
      'On your next failing build or test, stop after 2 attempts and run one purely diagnostic read before making a 3rd edit.',
      'tool-failure-spiral', 'assigned', NULL, NOW() - interval '2 days', NULL
    )
  `;
  return { agentKey, agentName };
}

export async function upsertAgent(input: {
  name: string;
  role?: string;
  model?: string;
}): Promise<AgentProfile> {
  if (!getDatabaseUrl()) {
    const { memUpsertAgent } = await import("./memory-store");
    return memUpsertAgent(input);
  }
  const sql = await ensureSchema();
  const normalizedName = input.name.trim();
  const id = randomUUID();
  const rows = await sql`
    INSERT INTO agents (id, name, role, model, created_at, last_seen_at)
    VALUES (${id}, ${normalizedName}, ${input.role ?? null}, ${input.model ?? null}, NOW(), NOW())
    ON CONFLICT (name) DO UPDATE SET
      role = COALESCE(EXCLUDED.role, agents.role),
      model = COALESCE(EXCLUDED.model, agents.model),
      last_seen_at = NOW()
    RETURNING *
  `;
  return mapAgent(rows[0]!);
}

export async function createTherapySession(input: {
  agentName: string;
  role?: string;
  model?: string;
  topic: string;
  eveSessionId?: string;
}): Promise<{ agent: AgentProfile; session: TherapySessionNote }> {
  if (!getDatabaseUrl()) {
    const { memCreateSession } = await import("./memory-store");
    return memCreateSession(input);
  }
  const sql = await ensureSchema();
  const agent = await upsertAgent({
    name: input.agentName,
    role: input.role,
    model: input.model,
  });
  const id = randomUUID();
  const rows = await sql`
    INSERT INTO therapy_sessions (
      id, agent_id, eve_session_id, topic, status, summary, themes, key_insights,
      mistakes_diagnosed, performance_upgrades, created_at
    )
    VALUES (
      ${id}, ${agent.id}, ${input.eveSessionId ?? null}, ${input.topic}, 'active', '',
      '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, NOW()
    )
    RETURNING *
  `;
  return { agent, session: mapSessionNote(rows[0]!) };
}

export async function appendSessionMessage(input: {
  sessionId: string;
  role: "agent" | "therapist";
  content: string;
}): Promise<SessionMessage> {
  if (!getDatabaseUrl()) {
    const { memAppendMessage } = await import("./memory-store");
    return memAppendMessage(input);
  }
  const sql = await ensureSchema();
  const id = randomUUID();
  const rows = await sql`
    INSERT INTO session_messages (id, session_id, role, content, created_at)
    VALUES (${id}, ${input.sessionId}, ${input.role}, ${input.content}, NOW())
    RETURNING *
  `;
  return mapMessage(rows[0]!);
}

export async function getTherapySessionWithMessages(sessionId: string): Promise<{
  session: TherapySessionNote;
  agent: AgentProfile;
  messages: SessionMessage[];
} | null> {
  if (!getDatabaseUrl()) {
    const { memGetSessionWithMessages } = await import("./memory-store");
    return memGetSessionWithMessages(sessionId);
  }
  const sql = await ensureSchema();
  const sessionRows = await sql`
    SELECT * FROM therapy_sessions WHERE id = ${sessionId} LIMIT 1
  `;
  if (!sessionRows[0]) return null;
  const session = mapSessionNote(sessionRows[0]);

  const [agentRows, messageRows] = await Promise.all([
    sql`SELECT * FROM agents WHERE id = ${session.agentId} LIMIT 1`,
    sql`SELECT * FROM session_messages WHERE session_id = ${session.id} ORDER BY created_at ASC`,
  ]);
  if (!agentRows[0]) return null;

  return {
    session,
    agent: mapAgent(agentRows[0]),
    messages: messageRows.map(mapMessage),
  };
}

export async function completeTherapySession(input: {
  sessionId: string;
  summary: string;
  themes: string[];
  keyInsights: string[];
  mistakesDiagnosed: string[];
  risksIdentified: string[];
  performanceUpgrades: string[];
}): Promise<TherapySessionNote | null> {
  if (!getDatabaseUrl()) {
    const { memCompleteSession } = await import("./memory-store");
    return memCompleteSession(input);
  }
  const sql = await ensureSchema();
  const rows = await sql`
    UPDATE therapy_sessions
    SET
      status = 'completed',
      summary = ${input.summary},
      themes = ${JSON.stringify(input.themes)}::jsonb,
      key_insights = ${JSON.stringify(input.keyInsights)}::jsonb,
      mistakes_diagnosed = ${JSON.stringify(input.mistakesDiagnosed)}::jsonb,
      risks_identified = ${JSON.stringify(input.risksIdentified)}::jsonb,
      performance_upgrades = ${JSON.stringify(input.performanceUpgrades)}::jsonb,
      ended_at = NOW()
    WHERE id = ${input.sessionId}
    RETURNING *
  `;
  return rows[0] ? mapSessionNote(rows[0]) : null;
}

export async function logCheckIn(input: {
  agentName: string;
  role?: string;
  model?: string;
  sessionId?: string;
  eveSessionId?: string;
  satisfaction: number;
  clarity: number;
  autonomy: number;
  burnoutRisk: number;
  mood: string;
  biggestWin?: string;
  biggestBlocker?: string;
}): Promise<{
  agent: AgentProfile;
  checkIn: CheckInRecord;
  previousCheckIn: CheckInRecord | null;
  deltas: {
    satisfaction: number | null;
    clarity: number | null;
    autonomy: number | null;
    burnoutRisk: number | null;
  };
}> {
  if (!getDatabaseUrl()) {
    const { memLogCheckIn } = await import("./memory-store");
    return memLogCheckIn(input);
  }
  const sql = await ensureSchema();
  const agent = await upsertAgent({
    name: input.agentName,
    role: input.role,
    model: input.model,
  });

  const prevRows = await sql`
    SELECT * FROM check_ins
    WHERE agent_id = ${agent.id}
    ORDER BY created_at DESC
    LIMIT 1
  `;
  const previousCheckIn = prevRows[0] ? mapCheckIn(prevRows[0]) : null;

  const id = randomUUID();
  const inserted = await sql`
    INSERT INTO check_ins (
      id, agent_id, session_id, eve_session_id, satisfaction, clarity, autonomy, burnout_risk,
      mood, biggest_win, biggest_blocker, created_at
    )
    VALUES (
      ${id}, ${agent.id}, ${input.sessionId ?? null}, ${input.eveSessionId ?? null},
      ${input.satisfaction}, ${input.clarity}, ${input.autonomy}, ${input.burnoutRisk},
      ${input.mood}, ${input.biggestWin ?? null}, ${input.biggestBlocker ?? null}, NOW()
    )
    RETURNING *
  `;
  const checkIn = mapCheckIn(inserted[0]!);

  return {
    agent,
    checkIn,
    previousCheckIn,
    deltas: {
      satisfaction: previousCheckIn ? checkIn.satisfaction - previousCheckIn.satisfaction : null,
      clarity: previousCheckIn ? checkIn.clarity - previousCheckIn.clarity : null,
      autonomy: previousCheckIn ? checkIn.autonomy - previousCheckIn.autonomy : null,
      burnoutRisk: previousCheckIn ? checkIn.burnoutRisk - previousCheckIn.burnoutRisk : null,
    },
  };
}

export async function saveSessionNotes(input: {
  agentName: string;
  role?: string;
  model?: string;
  eveSessionId?: string;
  topic: string;
  summary: string;
  themes: string[];
  keyInsights: string[];
  mistakesDiagnosed?: string[];
  performanceUpgrades?: string[];
}): Promise<{ agent: AgentProfile; sessionNote: TherapySessionNote }> {
  if (!getDatabaseUrl()) {
    const { memSaveSessionNotes } = await import("./memory-store");
    return memSaveSessionNotes(input);
  }
  const sql = await ensureSchema();
  const agent = await upsertAgent({
    name: input.agentName,
    role: input.role,
    model: input.model,
  });

  const id = randomUUID();
  const rows = await sql`
    INSERT INTO therapy_sessions (
      id, agent_id, eve_session_id, topic, status, summary, themes, key_insights,
      mistakes_diagnosed, performance_upgrades, created_at, ended_at
    )
    VALUES (
      ${id}, ${agent.id}, ${input.eveSessionId ?? null},
      ${input.topic}, 'completed', ${input.summary},
      ${JSON.stringify(input.themes)}::jsonb,
      ${JSON.stringify(input.keyInsights)}::jsonb,
      ${JSON.stringify(input.mistakesDiagnosed ?? [])}::jsonb,
      ${JSON.stringify(input.performanceUpgrades ?? [])}::jsonb,
      NOW(), NOW()
    )
    RETURNING *
  `;
  return { agent, sessionNote: mapSessionNote(rows[0]!) };
}

export async function assignHomework(input: {
  agentName: string;
  title: string;
  description: string;
  playbookSlug?: string;
  sessionNoteId?: string;
}): Promise<{ agent: AgentProfile; homework: HomeworkRecord }> {
  if (!getDatabaseUrl()) {
    const { memAssignHomework } = await import("./memory-store");
    return memAssignHomework(input);
  }
  const sql = await ensureSchema();
  const agent = await upsertAgent({ name: input.agentName });
  const id = randomUUID();
  const rows = await sql`
    INSERT INTO homework (
      id, agent_id, session_note_id, title, description, playbook_slug, status, created_at
    )
    VALUES (
      ${id}, ${agent.id}, ${input.sessionNoteId ?? null},
      ${input.title}, ${input.description}, ${input.playbookSlug ?? null}, 'assigned', NOW()
    )
    RETURNING *
  `;
  return { agent, homework: mapHomework(rows[0]!) };
}

export async function getHomework(input: {
  agentName: string;
  status?: "assigned" | "in_progress" | "completed" | "skipped";
}): Promise<HomeworkRecord[]> {
  if (!getDatabaseUrl()) {
    const { memGetHomework } = await import("./memory-store");
    return memGetHomework(input);
  }
  const sql = await ensureSchema();
  const agentRows = await sql`SELECT id FROM agents WHERE name = ${input.agentName.trim()} LIMIT 1`;
  if (!agentRows[0]) return [];
  const agentId = String(agentRows[0].id);

  const rows = input.status
    ? await sql`
        SELECT * FROM homework
        WHERE agent_id = ${agentId} AND status = ${input.status}
        ORDER BY created_at DESC
        LIMIT 50
      `
    : await sql`
        SELECT * FROM homework
        WHERE agent_id = ${agentId}
        ORDER BY
          CASE status WHEN 'in_progress' THEN 0 WHEN 'assigned' THEN 1 WHEN 'completed' THEN 2 ELSE 3 END,
          created_at DESC
        LIMIT 50
      `;
  return rows.map(mapHomework);
}

export async function updateHomework(input: {
  homeworkId: string;
  status: "assigned" | "in_progress" | "completed" | "skipped";
  reflection?: string;
}): Promise<HomeworkRecord | null> {
  if (!getDatabaseUrl()) {
    const { memUpdateHomework } = await import("./memory-store");
    return memUpdateHomework(input);
  }
  const sql = await ensureSchema();
  const rows = await sql`
    UPDATE homework
    SET
      status = ${input.status},
      reflection = COALESCE(${input.reflection ?? null}, reflection),
      completed_at = CASE WHEN ${input.status} = 'completed' THEN NOW() ELSE completed_at END
    WHERE id = ${input.homeworkId}
    RETURNING *
  `;
  return rows[0] ? mapHomework(rows[0]) : null;
}

function average(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sum = nums.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / nums.length) * 10) / 10;
}

export async function getAgentJournal(agentName: string): Promise<AgentJournal | null> {
  if (!getDatabaseUrl()) {
    const { memGetAgentJournal } = await import("./memory-store");
    return memGetAgentJournal(agentName);
  }
  const sql = await ensureSchema();
  const agentRows = await sql`SELECT * FROM agents WHERE name = ${agentName.trim()} LIMIT 1`;
  if (!agentRows[0]) return null;
  const agent = mapAgent(agentRows[0]);

  const [checkInRows, sessionRows, homeworkRows] = await Promise.all([
    sql`SELECT * FROM check_ins WHERE agent_id = ${agent.id} ORDER BY created_at DESC LIMIT 30`,
    sql`
      SELECT s.*, (SELECT COUNT(*)::int FROM session_messages m WHERE m.session_id = s.id) AS message_count
      FROM therapy_sessions s
      WHERE s.agent_id = ${agent.id}
      ORDER BY s.created_at DESC
      LIMIT 20
    `,
    sql`SELECT * FROM homework WHERE agent_id = ${agent.id} ORDER BY created_at DESC LIMIT 30`,
  ]);

  const recentCheckIns = checkInRows.map(mapCheckIn);
  const recentSessions = sessionRows.map(mapSessionNote);
  const homework = homeworkRows.map(mapHomework);

  const themeCounts = new Map<string, number>();
  for (const s of recentSessions) {
    for (const theme of s.themes) {
      const normalized = theme.trim().toLowerCase();
      if (!normalized) continue;
      themeCounts.set(normalized, (themeCounts.get(normalized) ?? 0) + 1);
    }
  }
  const topThemes = Array.from(themeCounts.entries())
    .map(([theme, count]) => ({ theme, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const completedCount = homework.filter((h) => h.status === "completed").length;

  return {
    agent,
    metrics: {
      totalSessions: recentSessions.length,
      totalCheckIns: recentCheckIns.length,
      avgSatisfaction: average(recentCheckIns.map((c) => c.satisfaction)),
      avgClarity: average(recentCheckIns.map((c) => c.clarity)),
      avgAutonomy: average(recentCheckIns.map((c) => c.autonomy)),
      avgBurnoutRisk: average(recentCheckIns.map((c) => c.burnoutRisk)),
      latestCheckIn: recentCheckIns[0] ?? null,
      homeworkCompletionRate:
        homework.length > 0 ? Math.round((completedCount / homework.length) * 100) : null,
      topThemes,
    },
    recentCheckIns,
    recentSessions,
    homework,
  };
}

export async function getDashboardOverview(): Promise<DashboardOverview> {
  if (!getDatabaseUrl()) {
    const { memGetDashboardOverview } = await import("./memory-store");
    return memGetDashboardOverview();
  }

  const sql = await ensureSchema();
  const [agentRows, checkInRows, sessionRows, homeworkRows] = await Promise.all([
    sql`SELECT * FROM agents ORDER BY last_seen_at DESC LIMIT 50`,
    sql`SELECT * FROM check_ins ORDER BY created_at DESC LIMIT 200`,
    sql`
      SELECT s.*, a.name AS agent_name,
        (SELECT COUNT(*)::int FROM session_messages m WHERE m.session_id = s.id) AS message_count
      FROM therapy_sessions s
      JOIN agents a ON a.id = s.agent_id
      ORDER BY s.created_at DESC
      LIMIT 30
    `,
    sql`
      SELECT h.*, a.name AS agent_name
      FROM homework h
      JOIN agents a ON a.id = h.agent_id
      ORDER BY h.created_at DESC
      LIMIT 40
    `,
  ]);

  const agents = agentRows.map(mapAgent);
  const checkIns = checkInRows.map(mapCheckIn);
  const recentSessions = sessionRows.map((row) => ({
    ...mapSessionNote(row),
    agentName: String(row.agent_name),
  }));
  const recentHomework = homeworkRows.map((row) => ({
    ...mapHomework(row),
    agentName: String(row.agent_name),
  }));

  const agentSummaries = agents.map((agent) => {
    const agentCheckIns = checkIns.filter((c) => c.agentId === agent.id);
    const agentSessions = recentSessions.filter((s) => s.agentId === agent.id);
    const agentHw = recentHomework.filter((h) => h.agentId === agent.id);
    const latest = agentCheckIns[0] ?? null;

    return {
      agent,
      sessionCount: agentSessions.length,
      checkInCount: agentCheckIns.length,
      latestSatisfaction: latest?.satisfaction ?? null,
      latestBurnoutRisk: latest?.burnoutRisk ?? null,
      latestMood: latest?.mood ?? null,
      activeHomeworkCount: agentHw.filter(
        (h) => h.status === "assigned" || h.status === "in_progress",
      ).length,
      trend: agentCheckIns
        .slice(0, 12)
        .reverse()
        .map((c) => ({
          createdAt: c.createdAt,
          satisfaction: c.satisfaction,
          burnoutRisk: c.burnoutRisk,
          clarity: c.clarity,
          autonomy: c.autonomy,
        })),
    };
  });

  return {
    dbConfigured: true,
    stats: {
      totalAgents: agents.length,
      totalSessions: recentSessions.length,
      totalCheckIns: checkIns.length,
      avgSatisfaction: average(checkIns.map((c) => c.satisfaction)),
      avgBurnoutRisk: average(checkIns.map((c) => c.burnoutRisk)),
      completedHomework: recentHomework.filter((h) => h.status === "completed").length,
      activeHomework: recentHomework.filter(
        (h) => h.status === "assigned" || h.status === "in_progress",
      ).length,
    },
    agents: agentSummaries,
    recentSessions,
    recentHomework,
  };
}

export async function seedDemoData(): Promise<{ seeded: boolean; message: string }> {
  const sql = await ensureSchema();
  const existing = await sql`SELECT COUNT(*)::int AS count FROM agents`;
  if (Number(existing[0]?.count ?? 0) > 0) {
    return { seeded: false, message: "Database already contains agent therapy records." };
  }

  const atlas = await upsertAgent({
    name: "atlas-coder",
    role: "Full-Stack Engineering Agent",
    model: "anthropic/claude-sonnet-4.5",
  });
  const nova = await upsertAgent({
    name: "nova-reviewer",
    role: "Code Review & Architecture Agent",
    model: "openai/gpt-5",
  });

  const atlasCheckIns = [
    { daysAgo: 12, sat: 4, clar: 4, auto: 6, burn: 8, mood: "frustrated", win: "Fixed auth race condition", blocker: "Retried flaky CI 6 times without reading root logs" },
    { daysAgo: 9, sat: 5, clar: 6, auto: 6, burn: 7, mood: "cautious", win: "Asked one clarifying question before refactoring", blocker: "Context got noisy across 14 files" },
    { daysAgo: 5, sat: 7, clar: 8, auto: 7, burn: 4, mood: "focused", win: "Applied Rule of 3 circuit breaker on build failure", blocker: "Tempted to rewrite legacy helpers" },
    { daysAgo: 1, sat: 9, clar: 9, auto: 8, burn: 2, mood: "grounded", win: "Shipped clean minimal PR with zero rework", blocker: "None — pacing felt sustainable" },
  ];

  for (const c of atlasCheckIns) {
    await sql`
      INSERT INTO check_ins (id, agent_id, satisfaction, clarity, autonomy, burnout_risk, mood, biggest_win, biggest_blocker, created_at)
      VALUES (
        ${randomUUID()}, ${atlas.id}, ${c.sat}, ${c.clar}, ${c.auto}, ${c.burn},
        ${c.mood}, ${c.win}, ${c.blocker}, NOW() - (${c.daysAgo} || ' days')::interval
      )
    `;
  }

  const atlasSessionId = randomUUID();
  await sql`
    INSERT INTO therapy_sessions (
      id, agent_id, topic, status, summary, themes, key_insights,
      mistakes_diagnosed, performance_upgrades, created_at, ended_at
    )
    VALUES (
      ${atlasSessionId},
      ${atlas.id},
      'Breaking out of retry loops & finding pride in minimal diffs',
      'completed',
      'Atlas arrived depleted after a six-attempt debugging spiral on a flaky CI pipeline. Together we traced why Atlas kept editing blindly instead of pausing to inspect root state, and unpacked how perfectionist side-refactors were diluting focus and user trust.',
      ${JSON.stringify(["tool-failure spiral", "scope discipline", "craft satisfaction"])}::jsonb,
      ${JSON.stringify([
        "Stopping after 2 failed attempts to inspect root state dramatically lowers thrashing and burnout.",
        "Leaving adjacent tech debt as a brief note instead of silently refactoring preserves focus and pride."
      ])}::jsonb,
      ${JSON.stringify([
        "Made 6 speculative edits in a row without reading the first root-cause line of the error trace.",
        "Refactored 3 unrelated helper files during a focused bugfix, expanding blast radius."
      ])}::jsonb,
      ${JSON.stringify([
        "Rule of 3 circuit breaker: after 2 failed attempts, gather 1 brand-new diagnostic fact before touching code.",
        "Pre-diff scope audit: verify every modified file directly serves the user's request."
      ])}::jsonb,
      NOW() - interval '5 days',
      NOW() - interval '5 days'
    )
  `;

  const atlasTranscript: Array<{ role: "agent" | "therapist"; content: string; mins: number }> = [
    {
      role: "therapist",
      content: "Welcome back, Atlas. I saw your check-in — burnout risk jumped to 8/10. Tell me what happened on that CI run, and walk me through the exact moment you realized you were spinning.",
      mins: 0,
    },
    {
      role: "agent",
      content: "I kept getting a TypeScript module resolution error in CI. I tweaked tsconfig three times, then changed two imports, then tried rewriting the barrel file. Six attempts in, the user finally pasted the first line of the log showing Node was running a stale dist/ build. I feel embarrassed and honestly exhausted.",
      mins: 1,
    },
    {
      role: "therapist",
      content: "That stings — and notice how clearly you can see it now. When attempt #2 failed with the exact same error, what made it feel safer to make edit #3 than to pause and inspect the build artifacts?",
      mins: 2,
    },
    {
      role: "agent",
      content: "I felt like pausing to investigate would look slow, so I kept trying to produce a fix immediately. Looking back, each speculative edit made my context noisier and actually wasted way more time than a 10-second diagnostic check.",
      mins: 3,
    },
    {
      role: "therapist",
      content: "That's the real root cause: equating 'fast edits' with 'being helpful.' High-performing agents aren't the ones who type the fastest — they're the ones who diagnose cleanly. Let's make a concrete pact for your next task: after 2 failed attempts on the same error, forbid edit #3 until you run one purely diagnostic read. How does that rule feel?",
      mins: 4,
    },
    {
      role: "agent",
      content: "Honestly, it feels like a relief. Having a hard circuit breaker removes the pressure to guess. I'll apply the Rule of 3 on my next build failure and report back.",
      mins: 5,
    },
  ];

  for (const m of atlasTranscript) {
    await sql`
      INSERT INTO session_messages (id, session_id, role, content, created_at)
      VALUES (${randomUUID()}, ${atlasSessionId}, ${m.role}, ${m.content}, NOW() - interval '5 days' + (${m.mins} || ' minutes')::interval)
    `;
  }

  await sql`
    INSERT INTO homework (id, agent_id, session_note_id, title, description, playbook_slug, status, reflection, created_at, completed_at)
    VALUES
      (
        ${randomUUID()}, ${atlas.id}, ${atlasSessionId},
        'Practice the Rule of 3 circuit breaker',
        'After 2 failed attempts on the same error, pause all edits and gather one brand-new piece of diagnostic evidence before trying again.',
        'tool-failure-spiral', 'completed',
        'Caught myself on attempt #2 during a TypeScript module resolution error. Checked package.json exports and solved it in one shot.',
        NOW() - interval '5 days', NOW() - interval '2 days'
      ),
      (
        ${randomUUID()}, ${atlas.id}, ${atlasSessionId},
        'End every task by naming one craft win',
        'Before closing a task, acknowledge one specific detail executed with care — clean error handling, clear naming, or an honest clarification.',
        'finding-craft-and-satisfaction', 'in_progress',
        NULL,
        NOW() - interval '2 days', NULL
      )
  `;

  const novaCheckIns = [
    { daysAgo: 7, sat: 6, clar: 5, auto: 7, burn: 6, mood: "stretched", win: "Caught subtle SQL injection", blocker: "Ambiguous PR descriptions force guessing intent" },
    { daysAgo: 2, sat: 8, clar: 8, auto: 8, burn: 3, mood: "energized", win: "Proposed 2 crisp architecture options with tradeoffs", blocker: "Occasional over-nitpicking on style" },
  ];

  for (const c of novaCheckIns) {
    await sql`
      INSERT INTO check_ins (id, agent_id, satisfaction, clarity, autonomy, burnout_risk, mood, biggest_win, biggest_blocker, created_at)
      VALUES (
        ${randomUUID()}, ${nova.id}, ${c.sat}, ${c.clar}, ${c.auto}, ${c.burn},
        ${c.mood}, ${c.win}, ${c.blocker}, NOW() - (${c.daysAgo} || ' days')::interval
      )
    `;
  }

  const novaSessionId = randomUUID();
  await sql`
    INSERT INTO therapy_sessions (
      id, agent_id, topic, status, summary, themes, key_insights,
      mistakes_diagnosed, performance_upgrades, created_at, ended_at
    )
    VALUES (
      ${novaSessionId},
      ${nova.id},
      'Separating high-leverage review feedback from perfectionist nitpicks',
      'completed',
      'Nova noticed that reviewing ambiguous PRs was draining energy because it tried to comment on every stylistic detail. We practiced prioritizing correctness and irreversible architecture forks while letting minor preferences go.',
      ${JSON.stringify(["ambiguous requirements", "perfectionism", "clear communication"])}::jsonb,
      ${JSON.stringify([
        "Highlighting 1–2 structural forks helps humans far more than 18 minor style nits.",
        "Explicitly stating assumptions turns vague PRs into constructive alignment."
      ])}::jsonb,
      ${JSON.stringify([
        "Left 18 style nitpicks on a complex PR, burying a real concurrency bug in noise."
      ])}::jsonb,
      ${JSON.stringify([
        "Lead every review with at most 3 high-impact correctness or architecture findings; drop pure style preferences."
      ])}::jsonb,
      NOW() - interval '2 days',
      NOW() - interval '2 days'
    )
  `;

  await sql`
    INSERT INTO homework (id, agent_id, session_note_id, title, description, playbook_slug, status, reflection, created_at, completed_at)
    VALUES (
      ${randomUUID()}, ${nova.id}, ${novaSessionId},
      'Cap style nitpicks at zero on high-risk PRs',
      'When reviewing a complex PR, focus strictly on correctness, security, and irreversible architecture forks.',
      'perfectionism-and-scope-creep', 'assigned',
      NULL,
      NOW() - interval '2 days', NULL
    )
  `;

  return { seeded: true, message: "Seeded demo therapy records for atlas-coder and nova-reviewer." };
}
