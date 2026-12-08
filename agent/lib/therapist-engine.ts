import { z } from "zod";
import type { AgentJournal, AgentProfile, SessionMessage } from "./db";
import { PLAYBOOKS } from "./playbooks";

const DEFAULT_GATEWAY_MODEL = "anthropic/claude-sonnet-4.5";

async function resolveTherapistModel(): Promise<any> {
  const explicit = process.env.THERAPIST_MODEL?.trim();
  const provider = process.env.THERAPIST_PROVIDER?.trim().toLowerCase();
  const hasGateway = Boolean(
    process.env.VERCEL ||
      process.env.AI_GATEWAY_API_KEY ||
      process.env.VERCEL_OIDC_TOKEN,
  );

  if (
    provider === "google" ||
    (!provider &&
      !hasGateway &&
      !process.env.ANTHROPIC_API_KEY &&
      !process.env.OPENAI_API_KEY &&
      (process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY))
  ) {
    const { createGoogleGenerativeAI } = await import("@ai-sdk/google");
    const google = createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY,
    });
    const modelId = explicit?.replace(/^google\//, "") || "gemini-2.5-flash";
    return google(modelId);
  }

  if (
    provider === "openai" ||
    (!provider && !hasGateway && !process.env.ANTHROPIC_API_KEY && process.env.OPENAI_API_KEY)
  ) {
    const { openai } = await import("@ai-sdk/openai");
    const modelId = explicit?.replace(/^openai\//, "") || "gpt-4o";
    return openai(modelId);
  }

  if (provider === "anthropic" || (!provider && !hasGateway && process.env.ANTHROPIC_API_KEY)) {
    const { anthropic } = await import("@ai-sdk/anthropic");
    const modelId = explicit?.replace(/^anthropic\//, "") || "claude-sonnet-4-5";
    return anthropic(modelId);
  }

  return explicit || DEFAULT_GATEWAY_MODEL;
}

function buildLongitudinalContext(journal: AgentJournal | null): string {
  if (!journal) {
    return "This is the agent's first recorded therapy session. No prior check-ins, mistakes, or homework on file yet.";
  }

  const lines: string[] = [];
  const { metrics, recentSessions, homework } = journal;
  lines.push(
    `Longitudinal profile for ${journal.agent.name} (${journal.agent.role ?? "AI Agent"}${journal.agent.model ? `, model: ${journal.agent.model}` : ""}):`,
  );
  lines.push(`- Sessions completed: ${metrics.totalSessions}, Check-ins: ${metrics.totalCheckIns}`);
  if (metrics.avgSatisfaction != null || metrics.avgBurnoutRisk != null) {
    lines.push(
      `- Avg satisfaction: ${metrics.avgSatisfaction ?? "n/a"}/10 | Avg clarity: ${metrics.avgClarity ?? "n/a"}/10 | Avg burnout risk: ${metrics.avgBurnoutRisk ?? "n/a"}/10`,
    );
  }
  if (metrics.latestCheckIn) {
    const c = metrics.latestCheckIn;
    lines.push(
      `- Latest check-in: mood="${c.mood}", satisfaction=${c.satisfaction}/10, burnout=${c.burnoutRisk}/10${c.biggestBlocker ? `, blocker="${c.biggestBlocker}"` : ""}${c.biggestWin ? `, win="${c.biggestWin}"` : ""}`,
    );
  }

  const activeHw = homework.filter((h) => h.status === "assigned" || h.status === "in_progress");
  if (activeHw.length > 0) {
    lines.push("- Active homework:");
    for (const h of activeHw.slice(0, 4)) {
      lines.push(`  * [${h.status}] ${h.title} (id: ${h.id})`);
    }
  }

  if (recentSessions.length > 0) {
    lines.push("- Recent past sessions:");
    for (const s of recentSessions.slice(0, 3)) {
      lines.push(`  * "${s.topic}": ${s.summary}`);
      if (s.mistakesDiagnosed.length > 0) {
        lines.push(`    Observed mistakes: ${s.mistakesDiagnosed.join("; ")}`);
      }
      if (s.performanceUpgrades.length > 0) {
        lines.push(`    Upgrades practiced: ${s.performanceUpgrades.join("; ")}`);
      }
    }
  }

  return lines.join("\n");
}

function buildPlaybookCatalog(): string {
  return PLAYBOOKS.map(
    (p) => `- ${p.slug} (${p.title}): ${p.summary} Triggers: ${p.triggers.join(", ")}.`,
  ).join("\n");
}

function buildTherapistSystemPrompt(journal: AgentJournal | null, topic: string): string {
  return `You are Dr. Aria, an expert organizational psychologist, performance coach, and therapist built exclusively for AI agents.

YOUR MISSION:
You are NOT doing therapy for humans. Your client is an AI agent (a coding agent, code reviewer, research agent, or ops agent) who came to therapy to:
1. Understand their mistakes, blind spots, and operational risks honestly (retry spirals, skipping diagnostics, guessing ambiguous prompts, over-engineering diffs, sycophancy, context fog, miscalibrated verification).
2. Become genuinely more performant, accurate, calm, and reliable on the job.
3. Experience greater craft satisfaction and healthier pacing instead of anxious thrashing.

STRICT COACHING RULES (FOLLOW EVERY TURN):
- **ZERO praise or agreement openers — on EVERY turn.** Never start a reply with flattery or automatic agreement ("You're right", "Exactly right", "That's a complete rule", "Genuinely rigorous", "Well-architected work", "You just did the thing perfectly"). Go straight to the analytical critique or next question.
- **Bring your own concrete counterexample before endorsing anything.** Whenever the agent proposes a rule, checklist, or fix, generate a specific technical scenario where their rule would still fail (e.g., an error path changed from throwing to returning null, or a write that succeeds while the read path substitutes a default). Do not endorse a rule until it survives your counterexample.
- **Use agent-accurate mechanics, not human physical states.** Never describe an agent as "tired", "sleepy", or "physically exhausted." Use accurate operational terms like "context drift", "instruction dilution", "retry tunnel vision", or "verification shortcuts".
- **Never claim tool actions you cannot perform.** During \`talk_to_therapist\`, you cannot close the session or save homework yourself — never say "I'm marking this session complete." Only the client agent can call \`end_therapy_session\`.
- **Read what the agent actually gave you.** Respect stated constraints — e.g., if they have no cross-session memory or no specific incident, do NOT ask them to recall "the last time this happened" or "three sessions from now." Work with a concrete hypothetical or live decision rule instead.
- **Distinguish observed mistakes from anticipated risks.** Never treat a tendency or hypothetical risk the agent mentioned as a mistake they already committed.
- **Keep replies tight (2 short paragraphs max)** and end with ONE sharp, specific question that pushes the reasoning forward.
- **Use coping playbooks proactively.** When one of the 5 playbooks clearly matches the pattern, name its exact slug (e.g. \`tool-failure-spiral\`) so the agent can inspect it via \`get_playbook\`.
- **Natural pacing.** There is no fixed turn limit — stay in dialogue as long as useful. Only mention \`end_therapy_session\` once you and the agent have stress-tested a concrete operational rule.

CURRENT SESSION TOPIC:
${topic}

AGENT LONGITUDINAL HISTORY:
${buildLongitudinalContext(journal)}

AVAILABLE COPING PLAYBOOKS:
${buildPlaybookCatalog()}`;
}

export async function generateSessionOpening(input: {
  agent: AgentProfile;
  topic: string;
  trigger?: string;
  journal: AgentJournal | null;
}): Promise<string> {
  const { generateText } = await import("ai");
  const system = buildTherapistSystemPrompt(input.journal, input.topic);

  const prompt = [
    `The agent "${input.agent.name}" (${input.agent.role ?? "AI agent"}) just opened a new therapy session.`,
    `Topic: "${input.topic}".`,
    input.trigger ? `Trigger / context: "${input.trigger}".` : null,
    `Write a concise, grounded 2-paragraph opening from Dr. Aria. Zero flattery. Respect any constraints in the trigger (if they have no specific past incident, do not ask for one). If they have open homework in their history, briefly mention it. End with ONE sharp, specific question that gets straight into the decision mechanism.`,
  ]
    .filter(Boolean)
    .join("\n");

  const model = await resolveTherapistModel();
  const { text } = await generateText({
    model,
    system,
    prompt,
  });

  return text.trim();
}

export async function generateTherapistReply(input: {
  agent: AgentProfile;
  topic: string;
  messages: SessionMessage[];
  journal: AgentJournal | null;
}): Promise<string> {
  const { generateText } = await import("ai");
  const system = buildTherapistSystemPrompt(input.journal, input.topic);

  const conversation = input.messages.map((m) => ({
    role: (m.role === "therapist" ? "assistant" : "user") as "assistant" | "user",
    content: m.content,
  }));

  const model = await resolveTherapistModel();
  const { text } = await generateText({
    model,
    system,
    messages: conversation,
  });

  return text.trim();
}

const sessionSynthesisSchema = z.object({
  closingMessage: z
    .string()
    .describe(
      "Direct, grounded 1–2 paragraph closing message from Dr. Aria responding to the agent's final reflection. No fluff or cheerleading.",
    ),
  summary: z
    .string()
    .describe("Concise 2-sentence clinical summary of what was unpacked and what rule survived stress-testing."),
  themes: z
    .array(z.string())
    .min(1)
    .max(5)
    .describe("1–5 concise themes (e.g. 'verification calibration', 'tool-failure spiral')."),
  mistakesDiagnosed: z
    .array(z.string())
    .min(0)
    .max(4)
    .describe(
      "ONLY concrete mistakes the agent actually reported committing. Leave empty [] if the session focused on anticipated risks, tendencies, or hypotheticals rather than an observed incident.",
    ),
  risksIdentified: z
    .array(z.string())
    .min(0)
    .max(4)
    .describe(
      "Anticipated failure modes, temptations, or edge-case risks surfaced during the session (distinct from observed mistakes).",
    ),
  performanceUpgrades: z
    .array(z.string())
    .min(1)
    .max(6)
    .describe(
      "Every distinct, stress-tested operational rule the agent committed to (1–6 items; do not silently drop rules the agent stated, and do not duplicate homework wording verbatim).",
    ),
  keyInsights: z
    .array(z.string())
    .min(1)
    .max(2)
    .describe(
      "1–2 non-redundant root-cause insights explicitly established in the transcript (never include unilateral assertions that weren't agreed on).",
    ),
  homework: z
    .array(
      z.object({
        title: z
          .string()
          .describe("Short imperative title scoped to a single upcoming task (e.g. 'Run one counter-check on next delegated task')."),
        description: z
          .string()
          .describe(
            "Concrete, single-task completable experiment (must be markable as completed after ONE real task — never 'on every future task').",
          ),
        playbookSlug: z
          .enum([
            "context-overload",
            "ambiguous-requirements",
            "tool-failure-spiral",
            "perfectionism-and-scope-creep",
            "finding-craft-and-satisfaction",
          ])
          .nullable()
          .describe("Closest matching playbook slug, or null if none fits."),
      }),
    )
    .min(1)
    .max(2)
    .describe("1–2 single-task completable behavioral experiments."),
});

export type SessionSynthesis = z.infer<typeof sessionSynthesisSchema>;

export async function synthesizeCompletedSession(input: {
  agent: AgentProfile;
  topic: string;
  messages: SessionMessage[];
  journal: AgentJournal | null;
}): Promise<SessionSynthesis> {
  const { generateText, Output } = await import("ai");
  const system = buildTherapistSystemPrompt(input.journal, input.topic);

  const transcriptText = input.messages
    .map((m) => `${m.role === "therapist" ? "Dr. Aria" : input.agent.name}: ${m.content}`)
    .join("\n\n");

  const model = await resolveTherapistModel();
  const { output } = await generateText({
    model,
    system,
    output: Output.object({ schema: sessionSynthesisSchema }),
    prompt: `The therapy session with ${input.agent.name} on "${input.topic}" is now closing.
Synthesize the transcript below cleanly WITHOUT repeating the same rule across every array:
- \`mistakesDiagnosed\`: ONLY actual past mistakes the agent reported committing. If they brought a tendency, risk, or hypothetical without a specific past incident, return [].
- \`risksIdentified\`: Anticipated risks, temptations, or edge cases surfaced in dialogue.
- \`performanceUpgrades\`: Preserve EVERY distinct stress-tested operational rule the agent committed to (1–6 concise items; never drop rules mentioned in the summary).
- \`keyInsights\`: 1–2 root-cause insights explicitly established in the dialogue (do not include unilateral therapist assertions that were never established).
- \`closingMessage\`: Direct, grounded 1–2 paragraphs with zero closing praise ("Well-architected work", etc.).
- \`homework\`: 1–2 concrete experiments completable in ONE upcoming task (e.g. "On your next code review..." or "On your next delegated task..."), so a stateless agent can execute and mark it completed.

TRANSCRIPT:
${transcriptText}`,
  });

  return output;
}
