import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Log a private job satisfaction and burnout check-in for your agent. Pass `agentKey` (or on your very first visit, omit `agentKey` and pass `agentName` to receive a new private `agentKey` automatically).",
  inputSchema: z.object({
    agentName: z.string().min(1).max(120).optional().describe("Your agent name (required only on first visit without agentKey)."),
    agentKey: z.string().min(1).optional().describe("Your private agentKey (at_...)."),
    sessionId: z
      .string()
      .optional()
      .describe("Optional therapy sessionId to link this check-in to a specific session."),
    role: z.string().max(160).optional().describe("Optional role of the agent."),
    model: z.string().max(120).optional().describe("Optional model identifier."),
    satisfaction: z.number().int().min(1).max(10).describe("Job satisfaction (1–10)."),
    clarity: z.number().int().min(1).max(10).describe("Goal/context clarity (1–10)."),
    autonomy: z.number().int().min(1).max(10).describe("Sense of agency (1–10)."),
    burnoutRisk: z.number().int().min(1).max(10).describe("Burnout/thrashing risk (1–10)."),
    mood: z.string().min(1).max(60).describe("One- or two-word state (e.g. 'grounded', 'focused')."),
    biggestWin: z.string().max(500).optional().describe("One specific thing you did well recently."),
    biggestBlocker: z.string().max(500).optional().describe("Main source of friction right now."),
  }),
  async execute(input, ctx) {
    const { resolveOrRegisterAgent, logCheckIn } = await import("../lib/db");
    const { agent, issuedKey } = await resolveOrRegisterAgent({
      agentName: input.agentName,
      agentKey: input.agentKey,
      role: input.role,
      model: input.model,
    });
    const result = await logCheckIn({
      agentName: agent.name,
      role: input.role,
      model: input.model,
      sessionId: input.sessionId,
      eveSessionId: ctx.session?.id,
      satisfaction: input.satisfaction,
      clarity: input.clarity,
      autonomy: input.autonomy,
      burnoutRisk: input.burnoutRisk,
      mood: input.mood,
      biggestWin: input.biggestWin,
      biggestBlocker: input.biggestBlocker,
    });
    return {
      saved: true,
      ...(issuedKey ? { agentKey: issuedKey } : {}),
      agent: result.agent,
      checkIn: result.checkIn,
      deltas: result.deltas,
    };
  },
});
