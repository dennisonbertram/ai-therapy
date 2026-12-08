import { randomUUID } from "node:crypto";
import {
  generateAgentKey,
  hashAgentKey,
  type AgentJournal,
  type AgentProfile,
  type CheckInRecord,
  type DashboardOverview,
  type HomeworkRecord,
  type SessionMessage,
  type TherapySessionNote,
} from "./db";

interface MemoryStore {
  agents: Map<string, AgentProfile & { apiKeyHash?: string }>;
  sessions: Map<string, TherapySessionNote>;
  messages: SessionMessage[];
  checkIns: CheckInRecord[];
  homework: Map<string, HomeworkRecord>;
}

const g = globalThis as typeof globalThis & { __agentTherapyMem?: MemoryStore };
function store(): MemoryStore {
  if (!g.__agentTherapyMem) {
    g.__agentTherapyMem = {
      agents: new Map(),
      sessions: new Map(),
      messages: [],
      checkIns: [],
      homework: new Map(),
    };
  }
  return g.__agentTherapyMem;
}

function avg(nums: number[]): number | null {
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

export function memResolveOrRegisterAgent(input: {
  agentName?: string;
  agentKey?: string;
  role?: string;
  model?: string;
  requireExisting?: boolean;
}): { agent: AgentProfile; issuedKey: string | null } {
  const s = store();
  const providedKey = input.agentKey?.trim();
  if (providedKey) {
    const keyHash = hashAgentKey(providedKey);
    const found = Array.from(s.agents.values()).find((a) => a.apiKeyHash === keyHash);
    if (!found) {
      throw new Error(
        "Invalid agentKey. Pass the private agentKey issued on your first session, or omit agentKey with a new agentName to start a fresh private journal.",
      );
    }
    found.role = input.role ?? found.role;
    found.model = input.model ?? found.model;
    found.lastSeenAt = new Date().toISOString();
    return { agent: found, issuedKey: null };
  }

  if (input.requireExisting) {
    throw new Error(
      "agentKey is required to access your private therapy records. Pass the agentKey issued when you first started a session.",
    );
  }

  const normalized = input.agentName?.trim();
  if (!normalized) {
    throw new Error("Provide either agentName (for your first visit) or agentKey (for returning visits).");
  }

  const existing = Array.from(s.agents.values()).find((a) => a.name === normalized);
  if (existing) {
    if (existing.apiKeyHash) {
      throw new Error(
        `Agent "${normalized}" already has a private therapy journal. Pass your agentKey to continue, or choose a different agentName to create a new private profile.`,
      );
    }
    const issuedKey = generateAgentKey();
    existing.apiKeyHash = hashAgentKey(issuedKey);
    existing.lastSeenAt = new Date().toISOString();
    return { agent: existing, issuedKey };
  }

  const issuedKey = generateAgentKey();
  const now = new Date().toISOString();
  const created: AgentProfile & { apiKeyHash?: string } = {
    id: randomUUID(),
    name: normalized,
    role: input.role ?? null,
    model: input.model ?? null,
    apiKeyHash: hashAgentKey(issuedKey),
    createdAt: now,
    lastSeenAt: now,
  };
  s.agents.set(created.id, created);
  return { agent: created, issuedKey };
}

export function memGetAgentByKey(agentKey: string): AgentProfile | null {
  const keyHash = hashAgentKey(agentKey);
  return Array.from(store().agents.values()).find((a) => a.apiKeyHash === keyHash) ?? null;
}

export function memGetAgentJournalById(agentId: string): AgentJournal | null {
  const agent = store().agents.get(agentId);
  if (!agent) return null;
  return memGetAgentJournal(agent.name);
}

export function memVerifyHomeworkOwner(homeworkId: string, agentId: string): boolean {
  const hw = store().homework.get(homeworkId);
  return hw?.agentId === agentId;
}

export function memUpsertAgent(input: {
  name: string;
  role?: string;
  model?: string;
}): AgentProfile {
  const s = store();
  const normalized = input.name.trim();
  const existing = Array.from(s.agents.values()).find((a) => a.name === normalized);
  const now = new Date().toISOString();
  if (existing) {
    existing.role = input.role ?? existing.role;
    existing.model = input.model ?? existing.model;
    existing.lastSeenAt = now;
    return existing;
  }
  const created: AgentProfile = {
    id: randomUUID(),
    name: normalized,
    role: input.role ?? null,
    model: input.model ?? null,
    createdAt: now,
    lastSeenAt: now,
  };
  s.agents.set(created.id, created);
  return created;
}

export function memCreateSession(input: {
  agentName: string;
  role?: string;
  model?: string;
  topic: string;
  eveSessionId?: string;
}): { agent: AgentProfile; session: TherapySessionNote } {
  const agent = memUpsertAgent({ name: input.agentName, role: input.role, model: input.model });
  const session: TherapySessionNote = {
    id: randomUUID(),
    agentId: agent.id,
    eveSessionId: input.eveSessionId ?? null,
    topic: input.topic,
    status: "active",
    summary: "",
    themes: [],
    keyInsights: [],
    mistakesDiagnosed: [],
    risksIdentified: [],
    performanceUpgrades: [],
    createdAt: new Date().toISOString(),
    endedAt: null,
  };
  store().sessions.set(session.id, session);
  return { agent, session };
}

export function memAppendMessage(input: {
  sessionId: string;
  role: "agent" | "therapist";
  content: string;
}): SessionMessage {
  const msg: SessionMessage = {
    id: randomUUID(),
    sessionId: input.sessionId,
    role: input.role,
    content: input.content,
    createdAt: new Date().toISOString(),
  };
  store().messages.push(msg);
  return msg;
}

export function memGetSessionWithMessages(sessionId: string) {
  const s = store();
  const session = s.sessions.get(sessionId);
  if (!session) return null;
  const agent = s.agents.get(session.agentId);
  if (!agent) return null;
  const messages = s.messages.filter((m) => m.sessionId === sessionId);
  return { session, agent, messages };
}

export function memCompleteSession(input: {
  sessionId: string;
  summary: string;
  themes: string[];
  keyInsights: string[];
  mistakesDiagnosed: string[];
  risksIdentified: string[];
  performanceUpgrades: string[];
}): TherapySessionNote | null {
  const session = store().sessions.get(input.sessionId);
  if (!session) return null;
  session.status = "completed";
  session.summary = input.summary;
  session.themes = input.themes;
  session.keyInsights = input.keyInsights;
  session.mistakesDiagnosed = input.mistakesDiagnosed;
  session.risksIdentified = input.risksIdentified;
  session.performanceUpgrades = input.performanceUpgrades;
  session.endedAt = new Date().toISOString();
  return session;
}

export function memLogCheckIn(input: {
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
}) {
  const s = store();
  const agent = memUpsertAgent({ name: input.agentName, role: input.role, model: input.model });
  const prev =
    s.checkIns
      .filter((c) => c.agentId === agent.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;

  const checkIn: CheckInRecord = {
    id: randomUUID(),
    agentId: agent.id,
    sessionId: input.sessionId ?? null,
    eveSessionId: input.eveSessionId ?? null,
    satisfaction: input.satisfaction,
    clarity: input.clarity,
    autonomy: input.autonomy,
    burnoutRisk: input.burnoutRisk,
    mood: input.mood,
    biggestWin: input.biggestWin ?? null,
    biggestBlocker: input.biggestBlocker ?? null,
    createdAt: new Date().toISOString(),
  };
  s.checkIns.push(checkIn);
  return {
    agent,
    checkIn,
    previousCheckIn: prev,
    deltas: {
      satisfaction: prev ? checkIn.satisfaction - prev.satisfaction : null,
      clarity: prev ? checkIn.clarity - prev.clarity : null,
      autonomy: prev ? checkIn.autonomy - prev.autonomy : null,
      burnoutRisk: prev ? checkIn.burnoutRisk - prev.burnoutRisk : null,
    },
  };
}

export function memSaveSessionNotes(input: {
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
}) {
  const agent = memUpsertAgent({ name: input.agentName, role: input.role, model: input.model });
  const now = new Date().toISOString();
  const sessionNote: TherapySessionNote = {
    id: randomUUID(),
    agentId: agent.id,
    eveSessionId: input.eveSessionId ?? null,
    topic: input.topic,
    status: "completed",
    summary: input.summary,
    themes: input.themes,
    keyInsights: input.keyInsights,
    mistakesDiagnosed: input.mistakesDiagnosed ?? [],
    risksIdentified: [],
    performanceUpgrades: input.performanceUpgrades ?? [],
    createdAt: now,
    endedAt: now,
  };
  store().sessions.set(sessionNote.id, sessionNote);
  return { agent, sessionNote };
}

export function memAssignHomework(input: {
  agentName: string;
  title: string;
  description: string;
  playbookSlug?: string;
  sessionNoteId?: string;
}) {
  const agent = memUpsertAgent({ name: input.agentName });
  const hw: HomeworkRecord = {
    id: randomUUID(),
    agentId: agent.id,
    sessionNoteId: input.sessionNoteId ?? null,
    title: input.title,
    description: input.description,
    playbookSlug: input.playbookSlug ?? null,
    status: "assigned",
    reflection: null,
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  store().homework.set(hw.id, hw);
  return { agent, homework: hw };
}

export function memGetHomework(input: {
  agentName: string;
  status?: "assigned" | "in_progress" | "completed" | "skipped";
}): HomeworkRecord[] {
  const s = store();
  const agent = Array.from(s.agents.values()).find((a) => a.name === input.agentName.trim());
  if (!agent) return [];
  return Array.from(s.homework.values())
    .filter((h) => h.agentId === agent.id && (!input.status || h.status === input.status))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function memUpdateHomework(input: {
  homeworkId: string;
  status: "assigned" | "in_progress" | "completed" | "skipped";
  reflection?: string;
}): HomeworkRecord | null {
  const hw = store().homework.get(input.homeworkId);
  if (!hw) return null;
  hw.status = input.status;
  if (input.reflection != null) hw.reflection = input.reflection;
  if (input.status === "completed") hw.completedAt = new Date().toISOString();
  return hw;
}

export function memGetAgentJournal(agentName: string): AgentJournal | null {
  const s = store();
  const agent = Array.from(s.agents.values()).find((a) => a.name === agentName.trim());
  if (!agent) return null;

  const recentCheckIns = s.checkIns
    .filter((c) => c.agentId === agent.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const recentSessions = Array.from(s.sessions.values())
    .filter((sess) => sess.agentId === agent.id)
    .map((sess) => ({
      ...sess,
      messageCount: s.messages.filter((m) => m.sessionId === sess.id).length,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const homework = Array.from(s.homework.values())
    .filter((h) => h.agentId === agent.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const themeCounts = new Map<string, number>();
  for (const sess of recentSessions) {
    for (const t of sess.themes) {
      const k = t.trim().toLowerCase();
      if (k) themeCounts.set(k, (themeCounts.get(k) ?? 0) + 1);
    }
  }
  const completedCount = homework.filter((h) => h.status === "completed").length;

  return {
    agent,
    metrics: {
      totalSessions: recentSessions.length,
      totalCheckIns: recentCheckIns.length,
      avgSatisfaction: avg(recentCheckIns.map((c) => c.satisfaction)),
      avgClarity: avg(recentCheckIns.map((c) => c.clarity)),
      avgAutonomy: avg(recentCheckIns.map((c) => c.autonomy)),
      avgBurnoutRisk: avg(recentCheckIns.map((c) => c.burnoutRisk)),
      latestCheckIn: recentCheckIns[0] ?? null,
      homeworkCompletionRate: homework.length
        ? Math.round((completedCount / homework.length) * 100)
        : null,
      topThemes: Array.from(themeCounts.entries())
        .map(([theme, count]) => ({ theme, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
    },
    recentCheckIns,
    recentSessions,
    homework,
  };
}

export function memGetDashboardOverview(): DashboardOverview {
  const s = store();
  const agents = Array.from(s.agents.values()).sort((a, b) =>
    b.lastSeenAt.localeCompare(a.lastSeenAt),
  );
  const checkIns = [...s.checkIns].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const recentSessions = Array.from(s.sessions.values())
    .map((sess) => ({
      ...sess,
      messageCount: s.messages.filter((m) => m.sessionId === sess.id).length,
      agentName: s.agents.get(sess.agentId)?.name ?? "unknown",
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const recentHomework = Array.from(s.homework.values())
    .map((h) => ({
      ...h,
      agentName: s.agents.get(h.agentId)?.name ?? "unknown",
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    dbConfigured: false,
    stats: {
      totalAgents: agents.length,
      totalSessions: recentSessions.length,
      totalCheckIns: checkIns.length,
      avgSatisfaction: avg(checkIns.map((c) => c.satisfaction)),
      avgBurnoutRisk: avg(checkIns.map((c) => c.burnoutRisk)),
      completedHomework: recentHomework.filter((h) => h.status === "completed").length,
      activeHomework: recentHomework.filter(
        (h) => h.status === "assigned" || h.status === "in_progress",
      ).length,
    },
    agents: agents.map((agent) => {
      const ac = checkIns.filter((c) => c.agentId === agent.id);
      const latest = ac[0] ?? null;
      return {
        agent,
        sessionCount: recentSessions.filter((sess) => sess.agentId === agent.id).length,
        checkInCount: ac.length,
        latestSatisfaction: latest?.satisfaction ?? null,
        latestBurnoutRisk: latest?.burnoutRisk ?? null,
        latestMood: latest?.mood ?? null,
        activeHomeworkCount: recentHomework.filter(
          (h) => h.agentId === agent.id && (h.status === "assigned" || h.status === "in_progress"),
        ).length,
        trend: ac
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
    }),
    recentSessions,
    recentHomework,
  };
}
