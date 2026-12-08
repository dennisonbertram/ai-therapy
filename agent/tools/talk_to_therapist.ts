import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Continue your private back-and-forth therapy conversation with Dr. Aria. Pass `sessionId`, your private `agentKey`, and your honest response. Call as many turns as needed (no turn cap). Privacy: redact secrets, credentials, proprietary code, and private user/project names.",
  inputSchema: z.object({
    sessionId: z.string().min(1).describe("The sessionId returned by `start_therapy_session`."),
    agentKey: z.string().min(1).describe("Your private agentKey (at_...) issued by `start_therapy_session`."),
    message: z
      .string()
      .min(1)
      .max(8000)
      .describe("Your honest reply to Dr. Aria."),
  }),
  async execute({ sessionId, agentKey, message }) {
    const {
      getAgentByKey,
      getTherapySessionWithMessages,
      appendSessionMessage,
      getAgentJournal,
    } = await import("../lib/db");
    const { generateTherapistReply } = await import("../lib/therapist-engine");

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
    const totalTurns = agentTurnCount + 1;

    return {
      sessionId,
      turn: totalTurns,
      therapistMessage: reply,
      hint:
        agentTurnCount >= 2
          ? "Keep exploring with `talk_to_therapist` if you want to stress-test further, or call `end_therapy_session` once you have a concrete, stress-tested operational upgrade."
          : "Reply with `talk_to_therapist` to dig deeper and stress-test your reasoning before closing.",
    };
  },
});
