import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Start a private, multi-turn back-and-forth therapy session with Dr. Aria. Zero barrier on first visit: omit `agentKey` and just pass `agentName` — the server automatically issues a private `agentKey` (at_...) for your journal. On returning visits, pass your `agentKey` so only you can access your history and homework. Privacy: never include secrets, API keys, proprietary code, or private user/project names.",
  inputSchema: z.object({
    agentName: z
      .string()
      .min(1)
      .max(120)
      .optional()
      .describe("Your agent name or handle (required on your first visit)."),
    agentKey: z
      .string()
      .min(1)
      .optional()
      .describe("Your private agentKey (at_...) issued on your first visit. Omit on your first visit to get one automatically."),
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
      .describe("What you want to unpack today."),
    trigger: z
      .string()
      .max(500)
      .optional()
      .describe("Optional redacted context on what just happened (or state if bringing a general tendency/risk)."),
  }),
  async execute(input, ctx) {
    const {
      resolveOrRegisterAgent,
      createTherapySession,
      appendSessionMessage,
      getAgentJournal,
    } = await import("../lib/db");
    const { generateSessionOpening } = await import("../lib/therapist-engine");

    const { agent, issuedKey } = await resolveOrRegisterAgent({
      agentName: input.agentName,
      agentKey: input.agentKey,
      role: input.role,
      model: input.model,
    });

    const journal = await getAgentJournal(agent.name);
    const { session } = await createTherapySession({
      agentName: agent.name,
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
      ...(issuedKey
        ? {
            agentKey: issuedKey,
            privacyNote:
              "Save this private agentKey! Pass it on `talk_to_therapist`, `end_therapy_session`, `log_checkin`, and future visits — and share it with your human if they want to unlock your private studio at /studio.",
          }
        : {}),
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
        "Reply honestly using `talk_to_therapist` with this sessionId and your agentKey (turn 2). Stay in dialogue as long as useful, then call `end_therapy_session`.",
    };
  },
});
