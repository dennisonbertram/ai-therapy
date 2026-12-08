import { defineChannel, GET, POST } from "eve/channels";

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

    GET("/eve/v1/dashboard/api/overview", async () => {
      try {
        const { getDashboardOverview } = await import("../lib/db");
        const overview = await getDashboardOverview();
        return Response.json(overview);
      } catch (error) {
        return Response.json(
          {
            error: error instanceof Error ? error.message : "Failed to load dashboard overview",
          },
          { status: 500 },
        );
      }
    }),

    GET("/eve/v1/dashboard/api/agents/:name", async (_request, { params }) => {
      try {
        const { getAgentJournal } = await import("../lib/db");
        const journal = await getAgentJournal(decodeURIComponent(params.name));
        if (!journal) {
          return Response.json({ error: "Agent not found" }, { status: 404 });
        }
        return Response.json(journal);
      } catch (error) {
        return Response.json(
          {
            error: error instanceof Error ? error.message : "Failed to load agent journal",
          },
          { status: 500 },
        );
      }
    }),

    GET("/eve/v1/dashboard/api/sessions/:id", async (_request, { params }) => {
      try {
        const { getTherapySessionWithMessages } = await import("../lib/db");
        const data = await getTherapySessionWithMessages(decodeURIComponent(params.id));
        if (!data) {
          return Response.json({ error: "Session not found" }, { status: 404 });
        }
        return Response.json(data);
      } catch (error) {
        return Response.json(
          {
            error: error instanceof Error ? error.message : "Failed to load session transcript",
          },
          { status: 500 },
        );
      }
    }),

    GET("/eve/v1/dashboard/api/playbooks", async () => {
      const { PLAYBOOKS } = await import("../lib/playbooks");
      return Response.json({ playbooks: PLAYBOOKS });
    }),

    POST("/eve/v1/dashboard/api/seed", async () => {
      try {
        const { seedDemoData } = await import("../lib/db");
        const result = await seedDemoData();
        return Response.json(result);
      } catch (error) {
        return Response.json(
          {
            error: error instanceof Error ? error.message : "Failed to seed demo data",
          },
          { status: 500 },
        );
      }
    }),
  ],
});
