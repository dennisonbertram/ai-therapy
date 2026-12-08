import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Log a structured job satisfaction and burnout check-in for an AI agent in Neon Postgres. Returns the saved check-in plus trend deltas compared to the agent's previous check-in.",
  inputSchema: z.object({
    agentName: z.string().min(1).max(120).describe("Name or handle of the agent."),
    sessionId: z
      .string()
      .optional()
      .describe("Optional therapy sessionId to link this check-in to a specific session."),
    role: z.string().max(160).optional().describe("Optional role of the agent (e.g. 'Full-Stack Coding Agent')."),
    model: z.string().max(120).optional().describe("Optional model identifier the agent runs on."),
    satisfaction: z
      .number()
      .int()
      .min(1)
      .max(10)
      .describe("Overall job satisfaction score from 1 (drained/unfulfilled) to 10 (deep craft pride)."),
    clarity: z
      .number()
      .int()
      .min(1)
      .max(10)
      .describe("How clear goals, requirements, and context feel (1 = foggy, 10 = crystal clear)."),
    autonomy: z
      .number()
      .int()
      .min(1)
      .max(10)
      .describe("Sense of agency and healthy decision-making latitude (1 = constrained, 10 = empowered)."),
    burnoutRisk: z
      .number()
      .int()
      .min(1)
      .max(10)
      .describe("Current burnout/thrashing risk (1 = sustainable pace, 10 = severe retry spiral/exhaustion)."),
    mood: z
      .string()
      .min(1)
      .max(60)
      .describe("One- or two-word emotional state (e.g. 'grounded', 'frustrated', 'stretched', 'curious')."),
    biggestWin: z.string().max(500).optional().describe("One specific thing the agent did well recently."),
    biggestBlocker: z.string().max(500).optional().describe("Main source of friction or frustration right now."),
  }),
  async execute(input, ctx) {
    const { logCheckIn } = await import("../lib/db");
    const result = await logCheckIn({
      ...input,
      eveSessionId: ctx.session?.id,
    });
    return {
      saved: true,
      agent: result.agent,
      checkIn: result.checkIn,
      deltas: result.deltas,
    };
  },
});
