import { describe, expect, it } from "vitest";
import { positionCodes } from "../components/shared/position-utils";

describe("positionCodes", () => {
  it("normalises single codes", () => {
    expect(positionCodes("st")).toEqual(["ST"]);
    expect(positionCodes(" GK ")).toEqual(["GK"]);
  });

  it("splits multi-position strings", () => {
    expect(positionCodes("ST, GK")).toEqual(
      expect.arrayContaining(["ST", "GK"]),
    );
    expect(positionCodes("ST · GK")).toEqual(
      expect.arrayContaining(["ST", "GK"]),
    );
    expect(positionCodes("CB / RB")).toEqual(
      expect.arrayContaining(["CB", "RB"]),
    );
  });

  it("resolves long-form aliases", () => {
    expect(positionCodes("Goalkeeper")).toEqual(["GK"]);
    expect(positionCodes("Striker")).toEqual(["ST"]);
    expect(positionCodes("centre back")).toEqual(
      expect.arrayContaining(["CB"]),
    );
    expect(positionCodes("Center Back")).toEqual(
      expect.arrayContaining(["CB"]),
    );
  });

  it("returns empty for missing positions", () => {
    expect(positionCodes(null)).toEqual([]);
    expect(positionCodes(undefined)).toEqual([]);
    expect(positionCodes("")).toEqual([]);
    expect(positionCodes("   ")).toEqual([]);
  });
});
