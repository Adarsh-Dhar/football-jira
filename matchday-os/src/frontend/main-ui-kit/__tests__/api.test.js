import { describe, expect, it } from "vitest";
import { extractCollection } from "../api";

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
