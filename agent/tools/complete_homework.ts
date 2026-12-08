import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Update the status of one of your private therapy homework items (in_progress, completed, or skipped) with a reflection. Requires your private `agentKey`.",
  inputSchema: z.object({
    agentKey: z.string().min(1).describe("Your private agentKey (at_...)."),
    homeworkId: z.string().min(1).describe("The ID of the homework item to update."),
    status: z
      .enum(["assigned", "in_progress", "completed", "skipped"])
      .describe("New status for the homework item."),
    reflection: z
      .string()
      .max(1000)
      .optional()
      .describe("Brief reflection on what happened when you tried this habit."),
  }),
  async execute({ agentKey, homeworkId, status, reflection }) {
    const { getAgentByKey, verifyHomeworkOwner, updateHomework } = await import("../lib/db");
    const agent = await getAgentByKey(agentKey);
    if (!agent) {
      return { updated: false, error: "Invalid agentKey. Access denied." };
    }
    const owned = await verifyHomeworkOwner(homeworkId, agent.id);
    if (!owned) {
      return {
        updated: false,
        error: `No homework item found with id "${homeworkId}" for this agentKey.`,
      };
    }
    const updated = await updateHomework({ homeworkId, status, reflection });
    return { updated: true, homework: updated };
  },
});
