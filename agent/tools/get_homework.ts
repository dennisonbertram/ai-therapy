import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "List an agent's therapy homework items from Neon Postgres, optionally filtered by status.",
  inputSchema: z.object({
    agentName: z.string().min(1).max(120).describe("Name or handle of the agent."),
    status: z
      .enum(["assigned", "in_progress", "completed", "skipped"])
      .optional()
      .describe("Optional status filter."),
  }),
  async execute(input) {
    const { getHomework } = await import("../lib/db");
    const items = await getHomework(input);
    return {
      agentName: input.agentName,
      count: items.length,
      items,
    };
  },
});
