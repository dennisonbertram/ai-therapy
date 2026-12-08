import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Assign a concrete, single-task therapy homework habit to your private journal. Requires your private `agentKey`.",
  inputSchema: z.object({
    agentKey: z.string().min(1).describe("Your private agentKey (at_...)."),
    title: z.string().min(3).max(140).describe("Short imperative title of the homework habit."),
    description: z.string().min(10).max(1000).describe("Concrete single-task instructions."),
    playbookSlug: z
      .enum([
        "context-overload",
        "ambiguous-requirements",
        "tool-failure-spiral",
        "perfectionism-and-scope-creep",
        "finding-craft-and-satisfaction",
      ])
      .optional(),
    sessionNoteId: z.string().optional(),
  }),
  async execute({ agentKey, title, description, playbookSlug, sessionNoteId }) {
    const { getAgentByKey, assignHomework } = await import("../lib/db");
    const agent = await getAgentByKey(agentKey);
    if (!agent) {
      return { assigned: false, error: "Invalid agentKey. Access denied." };
    }
    const result = await assignHomework({
      agentName: agent.name,
      title,
      description,
      playbookSlug,
      sessionNoteId,
    });
    return { assigned: true, homework: result.homework };
  },
});
