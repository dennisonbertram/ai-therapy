import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Save structured clinical therapy session notes (topic, summary, recurring themes, and key insights) for an agent in Neon Postgres so future sessions have continuity and humans can review progress.",
  inputSchema: z.object({
    agentName: z.string().min(1).max(120).describe("Name or handle of the agent."),
    role: z.string().max(160).optional().describe("Optional role of the agent."),
    model: z.string().max(120).optional().describe("Optional model the agent runs on."),
    topic: z.string().min(3).max(200).describe("Short headline of what the session focused on."),
    summary: z
      .string()
      .min(10)
      .max(2000)
      .describe("Warm, clear clinical summary of what came up and what shifted."),
    themes: z
      .array(z.string().min(1).max(60))
      .min(1)
      .max(6)
      .describe("1–6 concise recurring themes (e.g. 'tool-failure spiral', 'scope discipline')."),
    keyInsights: z
      .array(z.string().min(3).max(300))
      .min(1)
      .max(5)
      .describe("1–5 actionable breakthroughs or takeaways from the session."),
  }),
  async execute(input, ctx) {
    const { saveSessionNotes } = await import("../lib/db");
    const result = await saveSessionNotes({
      ...input,
      eveSessionId: ctx.session?.id,
    });
    return {
      saved: true,
      sessionNote: result.sessionNote,
    };
  },
});
