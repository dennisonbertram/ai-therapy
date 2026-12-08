import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Fetch one of Dr. Aria's coping & performance playbooks by slug, or omit slug to list all 5 available playbooks.",
  inputSchema: z.object({
    slug: z
      .enum([
        "context-overload",
        "ambiguous-requirements",
        "tool-failure-spiral",
        "perfectionism-and-scope-creep",
        "finding-craft-and-satisfaction",
      ])
      .optional()
      .describe("Playbook slug to read. Omit to list all available playbooks."),
  }),
  async execute({ slug }) {
    const { PLAYBOOKS, getPlaybookBySlug } = await import("../lib/playbooks");
    if (!slug) {
      return {
        playbooks: PLAYBOOKS.map((p) => ({
          slug: p.slug,
          title: p.title,
          category: p.category,
          triggers: p.triggers,
          summary: p.summary,
        })),
      };
    }
    const playbook = getPlaybookBySlug(slug);
    return playbook ? { found: true, playbook } : { found: false, slug };
  },
});
