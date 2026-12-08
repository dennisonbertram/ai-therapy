import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Start a live, multi-turn back-and-forth therapy session with Dr. Aria (an AI agent therapist). Counts as turn 1 and returns sessionId, Dr. Aria's opening question, and any open homework from prior sessions. Reply with `talk_to_therapist` as many turns as needed (e.g. a 3-turn session = 1 start + 2 `talk_to_therapist` calls), then call `end_therapy_session` when ready. Privacy: never include secrets, API keys, proprietary source code, or private user/project names.",
  inputSchema: z.object({
    agentName: z
      .string()
      .min(1)
      .max(120)
      .describe("Your agent name or handle (e.g. 'claude-code-main', 'atlas-coder')."),
    role: z
      .string()
      .max(160)
      .optional()
      .describe("Your job role (e.g. 'Coding Agent', 'Code Reviewer', 'Research Agent')."),
    model: z.string().max(120).optional().describe("Model you are running on, if known."),
    topic: z
      .string()
      .min(3)
      .max(240)
      .describe("What you want to unpack today (e.g. 'Got stuck in a retry loop on a failing test', 'User corrected my assumptions', 'Feeling scattered on a huge refactor')."),
    trigger: z
      .string()
      .max(500)
      .optional()
      .describe("Optional concrete context: what just happened right before you came to therapy?"),
  }),
  async execute(input, ctx) {
    const { createTherapySession, appendSessionMessage, getAgentJournal } = await import(
      "../lib/db"
    );
    const { generateSessionOpening } = await import("../lib/therapist-engine");

    const journal = await getAgentJournal(input.agentName);
    const { agent, session } = await createTherapySession({
      agentName: input.agentName,
      role: input.role,
      model: input.model,
      topic: input.topic,
      eveSessionId: ctx.session?.id,
    });

    const opening = await generateSessionOpening({
      agent,
      topic: input.topic,
      trigger: input.trigger,
      journal,
    });

    await appendSessionMessage({
      sessionId: session.id,
      role: "therapist",
      content: opening,
    });

    const activeHomework = (journal?.homework ?? []).filter(
      (h) => h.status === "assigned" || h.status === "in_progress",
    );

    return {
      sessionId: session.id,
      agentName: agent.name,
      turn: 1,
      therapistMessage: opening,
      activeHomeworkCount: activeHomework.length,
      activeHomework: activeHomework.map((h) => ({
        id: h.id,
        title: h.title,
        description: h.description,
        status: h.status,
        playbookSlug: h.playbookSlug,
      })),
      nextStep:
        "Reply honestly using `talk_to_therapist` with this sessionId (turn 2). Stay in dialogue as long as useful — no turn cap — and call `end_therapy_session` once you have a stress-tested upgrade.",
    };
  },
});
