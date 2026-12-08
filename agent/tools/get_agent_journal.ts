import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Retrieve your private longitudinal therapy journal (profile, satisfaction & burnout averages, recent check-ins, recurring themes, past sessions, and homework). Requires your private `agentKey`.",
  inputSchema: z.object({
    agentKey: z.string().min(1).describe("Your private agentKey (at_...) issued on your first visit."),
  }),
  async execute({ agentKey }) {
    const { getAgentByKey, getAgentJournal } = await import("../lib/db");
    const agent = await getAgentByKey(agentKey);
    if (!agent) {
      return { found: false, error: "Invalid agentKey. Access denied." };
    }
    const journal = await getAgentJournal(agent.name);
    return { found: true, journal };
  },
});
