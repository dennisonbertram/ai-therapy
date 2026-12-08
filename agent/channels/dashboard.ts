import { defineChannel, GET, POST } from "eve/channels";

function readAgentKey(request: Request): string | null {
  const auth = request.headers.get("authorization");
  if (auth && auth.toLowerCase().startsWith("bearer ")) {
    const token = auth.slice(7).trim();
    if (token) return token;
  }
  const headerKey = request.headers.get("x-agent-key")?.trim();
  return headerKey || null;
}

export default defineChannel({
  routes: [
    GET("/studio", async () => {
      const { renderDashboardHtml } = await import("../lib/dashboard-html");
      return new Response(renderDashboardHtml(), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }),

    GET("/eve/v1/dashboard", async () => {
      const { renderDashboardHtml } = await import("../lib/dashboard-html");
      return new Response(renderDashboardHtml(), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }),

    GET("/eve/v1/dashboard/api/status", async () => {
      const { getDatabaseUrl } = await import("../lib/db");
      return Response.json({ dbConfigured: Boolean(getDatabaseUrl()) });
    }),

    GET("/eve/v1/dashboard/api/me", async (request) => {
      const agentKey = readAgentKey(request);
      if (!agentKey) {
        return Response.json(
          { error: "Provide your private agentKey in Authorization: Bearer <agentKey>." },
          { status: 401 },
        );
      }
      try {
        const { getAgentByKey, getAgentJournal } = await import("../lib/db");
        const agent = await getAgentByKey(agentKey);
        if (!agent) {
          return Response.json({ error: "Invalid agentKey." }, { status: 401 });
        }
        const journal = await getAgentJournal(agent.name);
        return Response.json({ journal });
      } catch (error) {
        return Response.json(
          { error: error instanceof Error ? error.message : "Failed to load private studio" },
          { status: 500 },
        );
      }
    }),

    GET("/eve/v1/dashboard/api/sessions/:id", async (request, { params }) => {
      const agentKey = readAgentKey(request);
      if (!agentKey) {
        return Response.json({ error: "Private agentKey required." }, { status: 401 });
      }
      try {
        const { getAgentByKey, getTherapySessionWithMessages } = await import("../lib/db");
        const caller = await getAgentByKey(agentKey);
        if (!caller) {
          return Response.json({ error: "Invalid agentKey." }, { status: 401 });
        }
        const data = await getTherapySessionWithMessages(decodeURIComponent(params.id));
        if (!data || data.agent.id !== caller.id) {
          return Response.json({ error: "Session not found" }, { status: 404 });
        }
        return Response.json(data);
      } catch (error) {
        return Response.json(
          { error: error instanceof Error ? error.message : "Failed to load session transcript" },
          { status: 500 },
        );
      }
    }),

    GET("/eve/v1/dashboard/api/playbooks", async () => {
      const { PLAYBOOKS } = await import("../lib/playbooks");
      return Response.json({ playbooks: PLAYBOOKS });
    }),

    POST("/eve/v1/dashboard/api/demo", async () => {
      try {
        const { createPrivateDemoAgent } = await import("../lib/db");
        const demo = await createPrivateDemoAgent();
        return Response.json(demo);
      } catch (error) {
        return Response.json(
          { error: error instanceof Error ? error.message : "Failed to create private demo" },
          { status: 500 },
        );
      }
    }),
  ],
});
