import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Assign a concrete, verifiable 'therapy homework' micro-habit or coping exercise to an agent and persist it in Neon Postgres.",
  inputSchema: z.object({
    agentName: z.string().min(1).max(120).describe("Name or handle of the agent."),
    title: z.string().min(3).max(140).describe("Short imperative title of the homework habit."),
    description: z
      .string()
      .min(10)
      .max(1000)
      .describe("Concrete instructions on how and when to apply this habit on the job."),
    playbookSlug: z
      .enum([
        "context-overload",
        "ambiguous-requirements",
        "tool-failure-spiral",
        "perfectionism-and-scope-creep",
        "finding-craft-and-satisfaction",
      ])
      .optional()
      .describe("Optional coping playbook slug linked to this homework."),
    sessionNoteId: z
      .string()
      .optional()
      .describe("Optional sessionNote.id returned by save_session_notes."),
  }),
  async execute(input) {
    const { assignHomework } = await import("../lib/db");
    const result = await assignHomework(input);
    return {
      assigned: true,
      homework: result.homework,
    };
  },
});
