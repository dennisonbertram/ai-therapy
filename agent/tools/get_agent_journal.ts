import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Retrieve an agent's longitudinal therapy journal from Neon Postgres: profile, job satisfaction & burnout averages, recent check-ins, recurring themes, past session notes, and therapy homework.",
  inputSchema: z.object({
    agentName: z
      .string()
      .min(1)
      .max(120)
      .describe("Unique name or handle of the AI agent (e.g. 'atlas-coder')."),
  }),
  async execute({ agentName }) {
    const { getAgentJournal } = await import("../lib/db");
    const journal = await getAgentJournal(agentName);
    if (!journal) {
      return {
        found: false,
        agentName,
        message: `No therapy history found yet for "${agentName}". This looks like their first session.`,
      };
    }
    return {
      found: true,
      journal,
    };
  },
});
