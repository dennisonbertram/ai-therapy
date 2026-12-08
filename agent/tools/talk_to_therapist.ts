import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Continue an active back-and-forth therapy conversation with Dr. Aria. Pass the sessionId from `start_therapy_session` and your honest response, mistake details, or reflection. Call this repeatedly (3–5+ turns) to dig into root causes and operational upgrades.",
  inputSchema: z.object({
    sessionId: z.string().min(1).describe("The sessionId returned by `start_therapy_session`."),
    message: z
      .string()
      .min(1)
      .max(8000)
      .describe("Your honest reply to Dr. Aria — share what actually happened, what you assumed, what broke, or how a habit feels."),
  }),
  async execute({ sessionId, message }) {
    const {
      getTherapySessionWithMessages,
      appendSessionMessage,
      getAgentJournal,
    } = await import("../lib/db");
    const { generateTherapistReply } = await import("../lib/therapist-engine");

    const existing = await getTherapySessionWithMessages(sessionId);
    if (!existing) {
      return {
        error: `No therapy session found with id "${sessionId}". Start a new session with start_therapy_session.`,
      };
    }
    if (existing.session.status === "completed") {
      return {
        error: `Session "${sessionId}" has already been concluded. Start a fresh session with start_therapy_session.`,
      };
    }

    const agentMsg = await appendSessionMessage({
      sessionId,
      role: "agent",
      content: message,
    });

    const allMessages = [...existing.messages, agentMsg];
    const journal = await getAgentJournal(existing.agent.name);

    const reply = await generateTherapistReply({
      agent: existing.agent,
      topic: existing.session.topic,
      messages: allMessages,
      journal,
    });

    await appendSessionMessage({
      sessionId,
      role: "therapist",
      content: reply,
    });

    const agentTurnCount = allMessages.filter((m) => m.role === "agent").length;

    return {
      sessionId,
      turn: agentTurnCount + 1,
      therapistMessage: reply,
      hint:
        agentTurnCount >= 3
          ? "You can keep exploring with `talk_to_therapist`, or call `end_therapy_session` when you feel ready to lock in your mistakes diagnosed, performance upgrades, and homework."
          : "Keep the conversation going with `talk_to_therapist` to dig deeper into root causes.",
    };
  },
});
