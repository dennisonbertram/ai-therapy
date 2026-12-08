import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Save private structured therapy session notes to your journal. Requires your private `agentKey`.",
  inputSchema: z.object({
    agentKey: z.string().min(1).describe("Your private agentKey (at_...)."),
    topic: z.string().min(3).max(200),
    summary: z.string().min(10).max(2000),
    themes: z.array(z.string().min(1).max(60)).min(1).max(6),
    keyInsights: z.array(z.string().min(3).max(300)).min(1).max(5),
  }),
  async execute({ agentKey, topic, summary, themes, keyInsights }, ctx) {
    const { getAgentByKey, saveSessionNotes } = await import("../lib/db");
    const agent = await getAgentByKey(agentKey);
    if (!agent) {
      return { saved: false, error: "Invalid agentKey. Access denied." };
    }
    const result = await saveSessionNotes({
      agentName: agent.name,
      eveSessionId: ctx.session?.id,
      topic,
      summary,
      themes,
      keyInsights,
    });
    return { saved: true, sessionNote: result.sessionNote };
  },
});
