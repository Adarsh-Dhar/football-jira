// SCOUT DESK MCP server - streamable-HTTP endpoint mounted at /mcp.
//
// Exposes a curated set of read-only GET endpoints as MCP tools so
// MCP clients (Claude connectors, coding agents) can query club data.
// Tool calls are proxied internally over loopback HTTP using the
// MCP_INTERNAL_TOKEN principal configured in dev-auth.ts, so the
// public surface stays read-only and no Forge token is required.
//
// The endpoint itself is gated by MCP_ACCESS_TOKEN (sent as a
// bearer token or ?token= query param) because the ngrok URL is
// public. Disabled in production.
import { Router, type Request, type Response } from "express";
import { timingSafeEqual } from "node:crypto";

const PROTOCOL_VERSION = "2025-06-18";
const SERVER_INFO = { name: "scout-desk", version: "1.0.0" };

interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  // Module-relative GET path; ":param" segments are filled from args.
  path: string;
}

// Curated read-only scouting tools. Paths are absolute on the
// loopback server: /forge/rovo/* are the Scout Intelligence
// endpoints, which also accept the MCP_INTERNAL_TOKEN principal.
const EMPTY = { type: "object", properties: {} } as const;

const TOOLS: McpTool[] = [
  {
    name: "scout_health",
    description: "Backend health check including database status.",
    inputSchema: EMPTY,
    path: "/health",
  },
  {
    name: "list_scouting_targets",
    description:
      "Search the club's scouting target list (players tracked for recruitment). Optional filters: search text, position, recruitment status, pagination.",
    inputSchema: {
      type: "object",
      properties: {
        search: { type: "string", description: "Name/title search" },
        position: { type: "string" },
        status: {
          type: "string",
          description:
            "Recruitment stage: discovered | monitoring | shortlisted | trial | due_diligence | approval | signed | rejected",
        },
        page: { type: "integer" },
        pageSize: { type: "integer" },
      },
    },
    path: "/forge/rovo/scouting-targets",
  },
  {
    name: "get_player_profile",
    description:
      "Full scouting profile for one target: player details, submitted scouting reports and scouting assignments.",
    inputSchema: {
      type: "object",
      properties: {
        targetId: { type: "string", format: "uuid", description: "Target id" },
      },
      required: ["targetId"],
    },
    path: "/forge/rovo/player-profile",
  },
  {
    name: "list_assignments",
    description:
      "List scouting assignments (observation tasks). Optional filters: status, scout id, pagination.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          description: "assigned | in_progress | completed | cancelled",
        },
        scoutId: { type: "string" },
        page: { type: "integer" },
        pageSize: { type: "integer" },
      },
    },
    path: "/forge/rovo/assignments",
  },
  {
    name: "get_scouting_reports",
    description:
      "Submitted scouting reports (evaluations), optionally for one target. Drafts are never returned.",
    inputSchema: {
      type: "object",
      properties: {
        targetId: { type: "string", format: "uuid" },
      },
    },
    path: "/forge/rovo/scouting-reports",
  },
  {
    name: "compare_players",
    description:
      "Compare 2-6 scouting targets using their submitted reports: rating averages, recommendations, per-scout opinions and disagreements.",
    inputSchema: {
      type: "object",
      properties: {
        targetIds: {
          type: "array",
          items: { type: "string", format: "uuid" },
          minItems: 2,
          maxItems: 6,
          description: "Target ids to compare",
        },
      },
      required: ["targetIds"],
    },
    path: "/forge/rovo/compare-players",
  },
  {
    name: "get_scouting_shortlist",
    description:
      "Retrieve shortlist membership by shortlist ID or search text. Returns matching shortlist summaries, or the member target IDs/details when the shortlist is resolved.",
    inputSchema: {
      type: "object",
      properties: {
        shortlistId: { type: "string", format: "uuid" },
        search: { type: "string", description: "Shortlist title/position/requirements search" },
        position: { type: "string" },
        status: { type: "string", description: "open | closed" },
        page: { type: "integer" },
        pageSize: { type: "integer" },
      },
    },
    path: "/forge/rovo/scouting-shortlist",
  },
  {
    name: "get_positional_analysis",
    description:
      "Analyse positional recruitment coverage: approved squad-plan requirements, current squad depth, active target pipeline and open shortlists grouped by position.",
    inputSchema: {
      type: "object",
      properties: {
        position: { type: "string", description: "Optional position filter, e.g. CB or midfielder" },
      },
    },
    path: "/forge/rovo/positional-analysis",
  },
  {
    name: "get_recruitment_pipeline",
    description:
      "Recruitment pipeline summary: player counts per stage, assignment counts per status and total submitted reports.",
    inputSchema: EMPTY,
    path: "/forge/rovo/pipeline-summary",
  },
  {
    name: "get_player_statistics",
    description:
      "External provider statistics and GPS performance summaries for one target, with source, competition, season and freshness attribution.",
    inputSchema: {
      type: "object",
      properties: {
        targetId: { type: "string", format: "uuid", description: "Target id" },
      },
      required: ["targetId"],
    },
    path: "/forge/rovo/player-statistics",
  },
  {
    name: "get_player_observations",
    description:
      "Timestamped match observations and linked videos for one target, scoped to what the caller may see.",
    inputSchema: {
      type: "object",
      properties: {
        targetId: { type: "string", format: "uuid", description: "Target id" },
      },
      required: ["targetId"],
    },
    path: "/forge/rovo/player-observations",
  },
  {
    name: "get_player_videos",
    description:
      "Video library metadata and clip timecodes for one target. Watch URLs are never returned.",
    inputSchema: {
      type: "object",
      properties: {
        targetId: { type: "string", format: "uuid", description: "Target id" },
      },
      required: ["targetId"],
    },
    path: "/forge/rovo/player-videos",
  },
];

const MAX_TOOL_RESULT_CHARS = 100_000;

function internalBaseUrl(): string {
  const port = Number(process.env.PORT) || 4000;
  return `http://127.0.0.1:${port}`;
}

function internalHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "x-club-id": process.env.DEV_CLUB_ID ?? "11111111-1111-4111-8111-111111111111",
  };
  const token = process.env.MCP_INTERNAL_TOKEN;
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }
  return headers;
}

function toolPath(tool: McpTool, args: Record<string, unknown>): string {
  let path = tool.path;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(args ?? {})) {
    if (value === undefined || value === null) continue;
    if (path.includes(`:${key}`)) {
      path = path.replace(`:${key}`, encodeURIComponent(String(value)));
    } else {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  return qs ? `${path}?${qs}` : path;
}

async function callTool(
  name: string,
  args: Record<string, unknown>,
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) {
    return {
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
      isError: true,
    };
  }
  try {
    const res = await fetch(`${internalBaseUrl()}${toolPath(tool, args)}`, {
      headers: internalHeaders(),
      signal: AbortSignal.timeout(15_000),
    });
    const text = await res.text();
    let body = text;
    try {
      body = JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      // non-JSON upstream body - return raw
    }
    if (body.length > MAX_TOOL_RESULT_CHARS) {
      body = `${body.slice(0, MAX_TOOL_RESULT_CHARS)}\n...[truncated]`;
    }
    if (!res.ok) {
      return {
        content: [{ type: "text", text: `HTTP ${res.status}\n${body}` }],
        isError: true,
      };
    }
    return { content: [{ type: "text", text: body }] };
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Tool call failed: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
}

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function rpcResult(id: string | number | null | undefined, result: unknown) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function rpcError(
  id: string | number | null | undefined,
  code: number,
  message: string,
) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

async function handleRpc(msg: JsonRpcRequest) {
  switch (msg.method) {
    case "initialize":
      return rpcResult(msg.id, {
        protocolVersion:
          (msg.params?.protocolVersion as string) ?? PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      });
    case "ping":
      return rpcResult(msg.id, {});
    case "tools/list":
      return rpcResult(msg.id, {
        tools: TOOLS.map(({ name, description, inputSchema }) => ({
          name,
          description,
          inputSchema,
        })),
      });
    case "tools/call": {
      const params = (msg.params ?? {}) as {
        name?: string;
        arguments?: Record<string, unknown>;
      };
      const result = await callTool(params.name ?? "", params.arguments ?? {});
      return rpcResult(msg.id, result);
    }
    default:
      return rpcError(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

function tokenMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Auth gate shared by the /mcp router and the bare-domain POST /
// fallback mounted in index.ts. Requires MCP_ACCESS_TOKEN as a
// bearer token or ?token= query param when configured; open in
// local dev when unset (but the router 404s in production).
export function mcpAuth(req: Request, res: Response, next: () => void) {
  if (process.env.NODE_ENV === "production") {
    res.status(404).end();
    return;
  }
  const accessToken = process.env.MCP_ACCESS_TOKEN;
  if (!accessToken) {
    next();
    return;
  }
  const header = req.headers.authorization;
  const bearer =
    header?.toLowerCase().startsWith("bearer ")
      ? header.slice(7).trim()
      : null;
  const queryToken =
    typeof req.query.token === "string" ? req.query.token : null;
  // Last path segment also works (/mcp/<token>) for clients that
  // strip query strings. Harmless on plain /mcp or / since those
  // segments never equal the configured token.
  const segments = req.path.split("/").filter(Boolean);
  const pathToken = segments.length ? segments[segments.length - 1] : null;
  const provided = bearer ?? queryToken ?? pathToken;
  if (!provided || !tokenMatches(provided, accessToken)) {
    res.status(401).json({
      jsonrpc: "2.0",
      error: { code: -32001, message: "Unauthorized" },
    });
    return;
  }
  next();
}

// Streamable HTTP: clients POST JSON-RPC here. We answer with plain
// JSON (no SSE stream) which the spec permits when the client
// accepts application/json.
export async function mcpPost(req: Request, res: Response) {
  const body = req.body as JsonRpcRequest | JsonRpcRequest[];
  const messages = Array.isArray(body) ? body : [body];
  const responses: unknown[] = [];

  for (const msg of messages) {
    // Notifications (no id) get no response body.
    if (msg.id === undefined || msg.id === null) {
      if (msg.method === "notifications/initialized") continue;
      responses.push(rpcError(null, -32600, "Notifications not supported"));
      continue;
    }
    try {
      responses.push(await handleRpc(msg));
    } catch (error) {
      responses.push(
        rpcError(
          msg.id,
          -32603,
          error instanceof Error ? error.message : "Internal error",
        ),
      );
    }
  }

  if (responses.length === 0) {
    res.status(202).end();
    return;
  }
  res.json(Array.isArray(body) ? responses : responses[0]);
}

export function createMcpRouter(): Router {
  const router = Router();
  router.use(mcpAuth);
  // Regex path so /mcp/<token> reaches the handler as well as /mcp.
  router.post(/\/.*/, mcpPost);

  // No server-initiated SSE stream; GET is not supported.
  router.get("/", (_req: Request, res: Response) => {
    res.status(405).json({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed" },
    });
  });

  router.delete("/", (_req: Request, res: Response) => {
    res.status(405).end();
  });

  return router;
}
