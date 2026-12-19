import { invokeRemote } from "@forge/bridge";

// The active club is resolved from the authenticated Forge user's
// MATCHDAY CONTROL memberships during /forge/bootstrap. The frontend never
// decides which clubs a user is allowed to access.
let activeClubId = null;
// The authenticated Atlassian account id, set during /forge/bootstrap.
// Used only to scope client-side UI state (e.g. form drafts); it is
// never sent as authority - the backend resolves identity itself.
let activeAccountId = null;

export function setActiveClubId(clubId) {
  activeClubId = clubId || null;
}

export function getActiveClubId() {
  return activeClubId;
}

export function setActiveAccountId(accountId) {
  activeAccountId = accountId || null;
}

export function getActiveAccountId() {
  return activeAccountId;
}

function createIdempotencyKey() {
  return `forge-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    skipClubContext = false,
    idempotencyKey,
  } = options;

  const requestHeaders = {
    accept: "application/json",
    ...(body !== undefined
      ? { "content-type": "application/json" }
      : {}),
    ...headers,
  };

  // Club context is always supplied by the app's authenticated membership
  // selection. The backend independently verifies membership and RLS.
  if (!skipClubContext && activeClubId && !requestHeaders["x-club-id"]) {
    requestHeaders["x-club-id"] = activeClubId;
  }

  // The backend uses idempotency middleware on create operations. Supplying
  // a unique key for POST requests makes safe retries possible.
  if (method.toUpperCase() === "POST" && !requestHeaders["Idempotency-Key"]) {
    requestHeaders["Idempotency-Key"] =
      idempotencyKey || createIdempotencyKey();
  }

  // Forge Remote JSON.stringifies `body` itself before forwarding
  // it to the remote backend, so callers must pass the plain object.
  // Pre-serializing here would double-encode the payload: the
  // backend's express.json (strict mode) rejects a top-level JSON
  // string and answers "Malformed request body".
  const response = await invokeRemote({
    path,
    method,
    headers: requestHeaders,
    ...(body !== undefined ? { body } : {}),
  });

  if (!response || response.status < 200 || response.status >= 300) {
    const status = response?.status ?? 0;
    const message =
      response?.body?.error ??
      response?.body?.message ??
      `API request failed${status ? ` (${status})` : ""}`;

    const error = new Error(message);
    error.status = status;
    error.response = response?.body;
    throw error;
  }

  return response.body;
}

export function toQueryString(parameters = {}) {
  const query = Object.entries(parameters)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&");

  return query ? `?${query}` : "";
}

export function extractCollection(payload) {
  if (Array.isArray(payload)) {
    return { items: payload, meta: { total: payload.length } };
  }

  if (payload && Array.isArray(payload.data)) {
    return {
      items: payload.data,
      meta: payload.meta || { total: payload.data.length },
    };
  }

  if (payload && payload.data && Array.isArray(payload.data.items)) {
    return {
      items: payload.data.items,
      meta: payload.meta || payload.data.meta || {
        total: payload.data.items.length,
      },
    };
  }

  if (payload && Array.isArray(payload.items)) {
    return {
      items: payload.items,
      meta: payload.meta || { total: payload.items.length },
    };
  }

  return { items: [], meta: payload?.meta || { total: 0 } };
}
