import { beforeEach, describe, expect, it } from "vitest";

import { clearDraft, draftKey, hasDraft, readDraft, saveDraft } from "../components/shared/draft-store";
import { setActiveAccountId, setActiveClubId } from "../api";

describe("draft store", () => {
  beforeEach(() => {
    setActiveClubId("club-1");
    setActiveAccountId("user-1");
  });

  it("saves and restores values across a simulated remount", () => {
    const key = draftKey({ scope: "form", resource: "mod/res", recordId: "r1" });
    saveDraft(key, { title: "Session A", notes: "Bring bibs" });
    // A remount reads the same key - this is the restoration path
    // FormRenderer uses on mount.
    expect(readDraft(key)).toEqual({ title: "Session A", notes: "Bring bibs" });
    expect(hasDraft(key)).toBe(true);
  });

  it("scopes drafts by club, user, resource and record", () => {
    const a = draftKey({ scope: "f", resource: "m/r", recordId: "1" });
    const b = draftKey({ scope: "f", resource: "m/r", recordId: "2" });
    saveDraft(a, { x: "one" });
    expect(readDraft(b)).toBeNull();
    setActiveClubId("club-2");
    const c = draftKey({ scope: "f", resource: "m/r", recordId: "1" });
    expect(c).not.toBe(a);
    expect(readDraft(c)).toBeNull();
    setActiveAccountId("user-2");
    const d = draftKey({ scope: "f", resource: "m/r", recordId: "1" });
    expect(d).not.toBe(c);
  });

  it("preserves explicit empty strings but drops drafts with no defined values", () => {
    const key = draftKey({ scope: "f", resource: "m/r" });
    saveDraft(key, { x: "" });
    expect(readDraft(key)).toEqual({ x: "" });
    saveDraft(key, {});
    expect(hasDraft(key)).toBe(false);
  });

  it("clearDraft removes the entry so discarded work cannot resurrect", () => {
    const key = draftKey({ scope: "f", resource: "m/r" });
    saveDraft(key, { x: "v" });
    clearDraft(key);
    expect(readDraft(key)).toBeNull();
    expect(hasDraft(key)).toBe(false);
  });
});
