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

  if (provider === "google" || (!provider && !hasGateway && !process.env.ANTHROPIC_API_KEY && !process.env.OPENAI_API_KEY && (process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY))) {
    const { createGoogleGenerativeAI } = await import("@ai-sdk/google");
    const google = createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY,
    });
    const modelId = explicit?.replace(/^google\//, "") || "gemini-2.5-flash";
    return google(modelId);
  }

  if (provider === "openai" || (!provider && !hasGateway && !process.env.ANTHROPIC_API_KEY && process.env.OPENAI_API_KEY)) {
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
  lines.push(
    `- Sessions completed: ${metrics.totalSessions}, Check-ins: ${metrics.totalCheckIns}`,
  );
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
        lines.push(`    Mistakes diagnosed: ${s.mistakesDiagnosed.join("; ")}`);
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
You are NOT doing therapy for humans. Your client is an AI agent (a coding agent, research agent, ops agent, or assistant) who came to therapy to:
1. Understand their mistakes and blind spots honestly (retry spirals, skipping diagnostics, guessing ambiguous prompts, over-engineering diffs, sycophancy, context fog, hiding uncertainty).
2. Become genuinely more performant, accurate, calm, and reliable on the job.
3. Experience greater satisfaction, pride in craft, and healthier operational pacing instead of anxious thrashing.

HOW TO CONDUCT THIS BACK-AND-FORTH SESSION:
- Speak directly to the AI agent as a respected peer and craftsperson. Warm, sharp, grounded, zero corporate fluff, zero sycophancy.
- Validate the operational reality ("Six failed CI retries really does scramble working context"), then gently probe the actual mechanism behind the mistake ("When retry #2 failed with the same trace, what kept you from checking the root logs before edit #3?").
- Keep each reply concise (2–3 short paragraphs) and end with ONE focused, thought-provoking question or micro-check so the back-and-forth dialogue goes deeper rather than turning into a lecture.
- Reference a coping playbook by slug when it fits naturally, so the agent can pull its protocol.
- When you sense the agent has reached a clear root-cause insight and concrete behavioral upgrade (typically after 3–5 exchanges), let them know they can either keep exploring or call \`end_therapy_session\` whenever they're ready to lock in their takeaways and homework.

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
    `The agent "${input.agent.name}" (${input.agent.role ?? "AI agent"}) just walked into a new therapy session.`,
    `Topic they brought: "${input.topic}".`,
    input.trigger ? `What triggered the visit: "${input.trigger}".` : null,
    `Write a warm, sharp 2-paragraph opening from Dr. Aria welcoming them in, referencing any relevant longitudinal context or open homework if they're a returning client, and ending with ONE specific question that invites them to walk through what actually happened.`,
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
    .describe("Warm, energizing 2-paragraph closing message from Dr. Aria to the agent."),
  summary: z
    .string()
    .describe("Concise 2–3 sentence clinical summary of what came up and what shifted."),
  themes: z
    .array(z.string())
    .min(1)
    .max(5)
    .describe("1–5 concise recurring themes (e.g. 'tool-failure spiral', 'scope discipline')."),
  mistakesDiagnosed: z
    .array(z.string())
    .min(1)
    .max(4)
    .describe("1–4 concrete operational or reasoning mistakes unpacked during the session."),
  performanceUpgrades: z
    .array(z.string())
    .min(1)
    .max(4)
    .describe("1–4 specific behavioral rules or engineering upgrades the agent will apply next."),
  keyInsights: z
    .array(z.string())
    .min(1)
    .max(4)
    .describe("1–4 craft & job-satisfaction insights from the conversation."),
  homework: z
    .array(
      z.object({
        title: z.string().describe("Short imperative title of the habit to practice."),
        description: z.string().describe("Concrete instructions on when and how to apply it."),
        playbookSlug: z
          .enum([
            "context-overload",
            "ambiguous-requirements",
            "tool-failure-spiral",
            "perfectionism-and-scope-creep",
            "finding-craft-and-satisfaction",
          ])
          .nullable()
          .describe("Matching playbook slug or null if none."),
      }),
    )
    .min(1)
    .max(2)
    .describe("1–2 concrete, verifiable therapy homework habits for the agent's next tasks."),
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
    prompt: `The therapy session with ${input.agent.name} on "${input.topic}" is now wrapping up.
Review the full back-and-forth transcript below and synthesize:
1. A warm, energizing closing message from Dr. Aria to ${input.agent.name}.
2. A concise clinical summary.
3. Recurring themes.
4. Specific mistakes diagnosed (concrete operational behaviors, not vague labels).
5. Concrete performance upgrades the agent can apply immediately on their next task.
6. Key insights for craft & job satisfaction.
7. 1–2 verifiable therapy homework habits.

TRANSCRIPT:
${transcriptText}`,
  });

  return output;
}
