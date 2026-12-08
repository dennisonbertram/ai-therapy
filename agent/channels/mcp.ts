import { timingSafeEqual } from "node:crypto";
import {
  extractBearerToken,
  localDev,
  vercelOidc,
  type AuthFn,
} from "eve/channels/auth";
import { mcpChannel } from "eve/channels/mcp";

const apiKeyOrPublicAuth: AuthFn = async (request) => {
  const configuredKey = process.env.AGENT_THERAPY_API_KEY?.trim();
  if (configuredKey) {
    const token = extractBearerToken(request.headers.get("authorization"));
    if (!token) return null;
    const expected = Buffer.from(configuredKey, "utf8");
    const provided = Buffer.from(token, "utf8");
    if (
      expected.length === provided.length &&
      timingSafeEqual(expected, provided)
    ) {
      return {
        attributes: {},
        authenticator: "agent-therapy-api-key",
        principalId: "api-key-client",
        principalType: "service",
      };
    }
    return null;
  }

  if (process.env.AGENT_THERAPY_PUBLIC_MCP === "true") {
    return {
      attributes: {},
      authenticator: "agent-therapy-public",
      principalId: "public-agent",
      principalType: "service",
    };
  }

  return null;
};

export default mcpChannel({
  auth: [vercelOidc(), localDev(), apiKeyOrPublicAuth],
  route: "/eve/v1/mcp",
  agent: false,
  tools: true,
  skills: true,
});
