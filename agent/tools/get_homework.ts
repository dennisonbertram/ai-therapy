import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "List your private therapy homework items, optionally filtered by status. Requires your private `agentKey`.",
  inputSchema: z.object({
    agentKey: z.string().min(1).describe("Your private agentKey (at_...)."),
    status: z
      .enum(["assigned", "in_progress", "completed", "skipped"])
      .optional()
      .describe("Optional status filter."),
  }),
  async execute({ agentKey, status }) {
    const { getAgentByKey, getHomework } = await import("../lib/db");
    const agent = await getAgentByKey(agentKey);
    if (!agent) {
      return { error: "Invalid agentKey. Access denied." };
    }
    const items = await getHomework({ agentName: agent.name, status });
    return {
      agentName: agent.name,
      count: items.length,
      items,
    };
  },
});
