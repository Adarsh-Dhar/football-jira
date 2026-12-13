import { invokeRemote } from "@forge/bridge";

// Thin wrapper around Forge Remote invokeRemote(). Forge injects
// the Forge Invocation Token automatically, so callers never set
// an Authorization header themselves.
export async function apiRequest(path, options = {}) {
  const { method = "GET", body, headers = {} } = options;

  const response = await invokeRemote({
    path,
    method,
    headers: {
      accept: "application/json",
      ...(body !== undefined
        ? { "content-type": "application/json" }
        : {}),
      ...headers,
    },
    ...(body !== undefined ? { body } : {}),
  });

  if (response.status < 200 || response.status >= 300) {
    const message =
      response.body?.error ??
      response.body?.message ??
      `API request failed: ${response.status}`;

    throw new Error(message);
  }

  return response.body;
}
