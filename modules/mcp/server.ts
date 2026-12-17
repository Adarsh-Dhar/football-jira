// MATCHDAY OS MCP server - streamable-HTTP endpoint mounted at /mcp.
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
const SERVER_INFO = { name: "matchday-os", version: "1.0.0" };

interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  // Module-relative GET path; ":param" segments are filled from args.
  path: string;
}

const ID_SCHEMA = {
  type: "object",
  properties: {
    id: { type: "string", description: "Resource UUID" },
  },
  required: ["id"],
} as const;

const LIST_SCHEMA = {
  type: "object",
  properties: {
    limit: { type: "number", description: "Max rows to return" },
    offset: { type: "number", description: "Rows to skip" },
  },
} as const;

// Curated read-only tools. Paths are relative to /modules/<module>/.
const TOOLS: McpTool[] = [
  {
    name: "matchday_health",
    description: "Backend health check including database status.",
    inputSchema: { type: "object", properties: {} },
    path: "/health",
  },
  {
    name: "list_fixtures",
    description: "List football fixtures for the club.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/fixture-matchweek-manager/fixtures",
  },
  {
    name: "get_fixture",
    description: "Get a single fixture by ID.",
    inputSchema: ID_SCHEMA,
    path: "/modules/fixture-matchweek-manager/fixtures/:id",
  },
  {
    name: "list_matchweeks",
    description: "List matchweeks in the season.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/fixture-matchweek-manager/matchweeks",
  },
  {
    name: "list_competitions",
    description: "List competitions the club takes part in.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/fixture-matchweek-manager/competitions",
  },
  {
    name: "list_players",
    description: "List squad players for the club.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/squad-player-coordination/players",
  },
  {
    name: "get_player",
    description: "Get a single player by ID.",
    inputSchema: ID_SCHEMA,
    path: "/modules/squad-player-coordination/players/:id",
  },
  {
    name: "list_squads",
    description: "List squads (age groups / teams).",
    inputSchema: LIST_SCHEMA,
    path: "/modules/squad-player-coordination/squads",
  },
  {
    name: "list_injuries",
    description: "List recorded injuries.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/injury-management-rehabilitation/injuries",
  },
  {
    name: "list_player_availability",
    description: "List player availability records.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/injury-management-rehabilitation/availability",
  },
  {
    name: "list_staff",
    description: "List club staff members.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/staff-management-human-resources/staff",
  },
  {
    name: "list_departments",
    description: "List club departments.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/department-management/departments",
  },
  {
    name: "list_budgets",
    description: "List club budgets.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/finance-budgets-club-expenditure/budgets",
  },
  {
    name: "list_invoices",
    description: "List supplier invoices.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/finance-budgets-club-expenditure/invoices",
  },
  {
    name: "list_contracts",
    description: "List player contracts and registrations.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/contracts-transfers-registration/contracts",
  },
  {
    name: "list_transfer_targets",
    description: "List recruitment transfer targets.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/recruitment-scouting-talent-identification/targets",
  },
  {
    name: "list_club_kpis",
    description: "List club command-centre KPIs.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/club-command-centre/kpis",
  },
  {
    name: "list_briefings",
    description: "List AI operations intelligence briefings.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/ai-football-operations-intelligence/briefings",
  },
  {
    name: "list_decisions",
    description: "List tactical/strategic decisions.",
    inputSchema: LIST_SCHEMA,
    path: "/modules/tactical-strategy-decision-management/decisions",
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
