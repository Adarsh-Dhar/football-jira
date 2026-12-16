import { describe, expect, it } from "vitest";
import {
  buildSlots,
  parseFormation,
  slotCoordinates,
} from "../components/tactical/formation-utils";

describe("parseFormation", () => {
  it("parses standard formations", () => {
    expect(parseFormation("4-3-3")).toEqual([4, 3, 3]);
    expect(parseFormation("4-2-3-1")).toEqual([4, 2, 3, 1]);
    expect(parseFormation("5-3-2")).toEqual([5, 3, 2]);
  });

  it("rejects invalid formations", () => {
    expect(parseFormation("")).toBeNull();
    expect(parseFormation("4-3")).toBeNull(); // only 7 outfield
    expect(parseFormation("4-3-4")).toBeNull(); // 11 outfield
    expect(parseFormation("abc")).toBeNull();
    expect(parseFormation("4-3-3-3")).toBeNull(); // 13 outfield
  });
});

describe("buildSlots", () => {
  it("always includes a goalkeeper slot first", () => {
    const slots = buildSlots("4-3-3");
    expect(slots).toHaveLength(11);
    expect(slots[0].line).toBe("GK");
  });

  it("produces one slot per outfield player", () => {
    for (const formation of ["4-4-2", "4-3-3", "4-2-3-1", "3-5-2", "5-3-2"]) {
      expect(buildSlots(formation)).toHaveLength(11);
    }
  });

  it("falls back to the default formation for invalid input", () => {
    expect(buildSlots("nonsense")).toHaveLength(11);
  });

  it("gives every slot unique coordinates inside the pitch", () => {
    const slots = buildSlots("4-3-3");
    const coords = new Set(slots.map((s) => `${s.x},${s.y}`));
    expect(coords.size).toBe(slots.length);
    for (const slot of slots) {
      expect(slot.x).toBeGreaterThanOrEqual(0);
      expect(slot.x).toBeLessThanOrEqual(100);
      expect(slot.y).toBeGreaterThanOrEqual(0);
      expect(slot.y).toBeLessThanOrEqual(100);
    }
  });

  it("slotCoordinates rounds to integers for the JSONB payload", () => {
    const [gk] = buildSlots("4-4-2");
    const { x, y } = slotCoordinates(gk);
    expect(Number.isInteger(x)).toBe(true);
    expect(Number.isInteger(y)).toBe(true);
  });
});
