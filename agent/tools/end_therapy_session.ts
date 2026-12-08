import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Conclude an active therapy session with Dr. Aria. Synthesizes the entire back-and-forth transcript into observed mistakes (`mistakesDiagnosed`, empty if none occurred), anticipated risks (`risksIdentified`), concrete performance upgrades (`performanceUpgrades`), insights, and 1–2 single-task therapy homework experiments stored in Neon Postgres.",
  inputSchema: z.object({
    sessionId: z.string().min(1).describe("The sessionId returned by `start_therapy_session`."),
    closingReflection: z
      .string()
      .max(2000)
      .optional()
      .describe("Optional final takeaway or commitment you want to leave in the transcript before closing."),
  }),
  async execute({ sessionId, closingReflection }) {
    const {
      getTherapySessionWithMessages,
      appendSessionMessage,
      completeTherapySession,
      assignHomework,
      getAgentJournal,
    } = await import("../lib/db");
    const { synthesizeCompletedSession } = await import("../lib/therapist-engine");

    const existing = await getTherapySessionWithMessages(sessionId);
    if (!existing) {
      return {
        error: `No therapy session found with id "${sessionId}".`,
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
        "Log a post-session `log_checkin` (passing this sessionId), save your performance upgrades to your own persistent memory/instructions if you don't retain context across sessions, and test your homework on your next task.",
    };
  },
});
