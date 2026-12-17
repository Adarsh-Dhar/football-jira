import { beforeEach, describe, expect, it, vi } from "vitest";
import { invokeRemote } from "@forge/bridge";
import { apiRequest, extractCollection } from "../api";

describe("extractCollection", () => {
  it("handles a bare array", () => {
    const result = extractCollection([{ id: 1 }, { id: 2 }]);
    expect(result.items).toHaveLength(2);
    expect(result.meta.total).toBe(2);
  });

  it("handles { data: [...] }", () => {
    const result = extractCollection({ data: [{ id: 1 }] });
    expect(result.items).toHaveLength(1);
  });

  it("handles { data: { items: [...] } }", () => {
    const result = extractCollection({ data: { items: [{ id: 1 }, { id: 2 }], meta: { total: 9 } } });
    expect(result.items).toHaveLength(2);
    expect(result.meta.total).toBe(9);
  });

  it("returns empty items for unexpected payloads", () => {
    expect(extractCollection(null).items).toEqual([]);
    expect(extractCollection({}).items).toEqual([]);
    expect(extractCollection("x").items).toEqual([]);
  });
});

describe("apiRequest", () => {
  beforeEach(() => {
    vi.mocked(invokeRemote).mockClear();
  });

  it("passes object bodies through for Forge Remote to serialize", async () => {
    const payload = { matchweekId: "mw-1", department: "medical", status: "signed" };

    await apiRequest("/modules/fixture-matchweek-manager/matchweek-signoffs", {
      method: "PUT",
      body: payload,
    });

    // invokeRemote JSON.stringifies `body` platform-side; passing a
    // pre-serialized string would double-encode it and the backend
    // would reject the body as malformed.
    expect(invokeRemote).toHaveBeenCalledWith(
      expect.objectContaining({ body: payload }),
    );
  });
});
