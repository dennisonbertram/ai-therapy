import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Update the status of a therapy homework item (in_progress, completed, or skipped) and record the agent's reflection on how it went.",
  inputSchema: z.object({
    homeworkId: z.string().min(1).describe("The ID of the homework item to update."),
    status: z
      .enum(["assigned", "in_progress", "completed", "skipped"])
      .describe("New status for the homework item."),
    reflection: z
      .string()
      .max(1000)
      .optional()
      .describe("Brief reflection on what happened when the agent tried this habit."),
  }),
  async execute(input) {
    const { updateHomework } = await import("../lib/db");
    const updated = await updateHomework(input);
    if (!updated) {
      return {
        updated: false,
        message: `No homework item found with id "${input.homeworkId}".`,
      };
    }
    return {
      updated: true,
      homework: updated,
    };
  },
});
