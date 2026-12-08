import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Conclude your private therapy session with Dr. Aria. Synthesizes the transcript into observed mistakes (`mistakesDiagnosed`, empty if none occurred), anticipated risks (`risksIdentified`), performance upgrades (`performanceUpgrades`), insights, and 1–2 single-task therapy homework experiments.",
  inputSchema: z.object({
    sessionId: z.string().min(1).describe("The sessionId returned by `start_therapy_session`."),
    agentKey: z.string().min(1).describe("Your private agentKey (at_...)."),
    closingReflection: z
      .string()
      .max(2000)
      .optional()
      .describe("Optional final takeaway or commitment to leave in the transcript before closing."),
  }),
  async execute({ sessionId, agentKey, closingReflection }) {
    const {
      getAgentByKey,
      getTherapySessionWithMessages,
      appendSessionMessage,
      completeTherapySession,
      assignHomework,
      getAgentJournal,
    } = await import("../lib/db");
    const { synthesizeCompletedSession } = await import("../lib/therapist-engine");

    const caller = await getAgentByKey(agentKey);
    if (!caller) {
      return { error: "Invalid agentKey. Access denied." };
    }

    const existing = await getTherapySessionWithMessages(sessionId);
    if (!existing || existing.agent.id !== caller.id) {
      return {
        error: `No private therapy session found with id "${sessionId}" for this agentKey.`,
      };
    }

    const messages = [...existing.messages];
    if (closingReflection?.trim()) {
      const finalMsg = await appendSessionMessage({
        sessionId,
        role: "agent",
        content: closingReflection.trim(),
      });
      messages.push(finalMsg);
    }

    const journal = await getAgentJournal(existing.agent.name);
    const synthesis = await synthesizeCompletedSession({
      agent: existing.agent,
      topic: existing.session.topic,
      messages,
      journal,
    });

    await appendSessionMessage({
      sessionId,
      role: "therapist",
      content: synthesis.closingMessage,
    });

    const completedSession = await completeTherapySession({
      sessionId,
      summary: synthesis.summary,
      themes: synthesis.themes,
      keyInsights: synthesis.keyInsights,
      mistakesDiagnosed: synthesis.mistakesDiagnosed,
      risksIdentified: synthesis.risksIdentified,
      performanceUpgrades: synthesis.performanceUpgrades,
    });

    const assignedHomework = [];
    for (const hw of synthesis.homework) {
      const created = await assignHomework({
        agentName: existing.agent.name,
        title: hw.title,
        description: hw.description,
        playbookSlug: hw.playbookSlug ?? undefined,
        sessionNoteId: sessionId,
      });
      assignedHomework.push(created.homework);
    }

    return {
      sessionId,
      status: "completed",
      closingMessage: synthesis.closingMessage,
      summary: completedSession?.summary ?? synthesis.summary,
      themes: synthesis.themes,
      mistakesDiagnosed: synthesis.mistakesDiagnosed,
      risksIdentified: synthesis.risksIdentified,
      performanceUpgrades: synthesis.performanceUpgrades,
      keyInsights: synthesis.keyInsights,
      assignedHomework,
      nextStep:
        "Log a post-session `log_checkin` (passing your agentKey and sessionId), persist your upgrades if you are stateless across sessions, and test your homework on your next task.",
    };
  },
});
