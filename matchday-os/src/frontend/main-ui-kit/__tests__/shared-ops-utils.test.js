import { describe, expect, it } from "vitest";

import {
  buildUploadBody,
  DOCUMENT_CLASSIFICATIONS,
  encodeBase64,
  formatBytes,
  isOverdue,
  MAX_UPLOAD_BASE64_CHARS,
  memberLabel,
  toIso,
} from "../components/ops/shared-ops-utils";

describe("toIso", () => {
  it("parses date-only input at a fixed local hour", () => {
    const iso = toIso("2026-03-01");
    expect(new Date(iso).getTime()).toBe(
      new Date("2026-03-01T09:00:00").getTime(),
    );
  });

  it("passes through datetime-local input", () => {
    const iso = toIso("2026-03-01T14:30");
    expect(iso).toBe(new Date("2026-03-01T14:30").toISOString());
  });

  it("returns null for empty or invalid input", () => {
    expect(toIso("")).toBeNull();
    expect(toIso(null)).toBeNull();
    expect(toIso("not-a-date")).toBeNull();
  });
});

describe("memberLabel", () => {
  it("prefers the Atlassian account id and appends roles", () => {
    expect(
      memberLabel({ accountId: "ada@x.com", userId: "u-123", roles: ["admin", "physio"] }),
    ).toBe("ada@x.com (admin, physio)");
  });

  it("falls back to a truncated user id without roles", () => {
    expect(memberLabel({ userId: "abcdef123456", roles: [] })).toBe("abcdef12");
  });

  it("handles missing fields", () => {
    expect(memberLabel({})).toBe("member");
  });
});

describe("isOverdue", () => {
  const today = "2026-02-01";

  it("flags unfinished tasks past their due date", () => {
    expect(isOverdue({ dueOn: "2026-01-31", status: "open" }, today)).toBe(true);
    expect(isOverdue({ dueOn: "2026-01-31", status: "in_progress" }, today)).toBe(true);
  });

  it("ignores finished, undated and future tasks", () => {
    expect(isOverdue({ dueOn: "2026-01-31", status: "completed" }, today)).toBe(false);
    expect(isOverdue({ status: "open" }, today)).toBe(false);
    expect(isOverdue({ dueOn: "2026-02-02", status: "open" }, today)).toBe(false);
  });
});

describe("formatBytes", () => {
  it("formats across units", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
    expect(formatBytes(null)).toBe("");
  });
});

describe("encodeBase64", () => {
  it("round-trips UTF-8 text", () => {
    const encoded = encodeBase64("héllo wörld ✓");
    const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
    expect(new TextDecoder().decode(bytes)).toBe("héllo wörld ✓");
  });
});

describe("buildUploadBody", () => {
  const base = {
    title: "Report",
    fileName: "report.txt",
    category: "medical",
    classification: "internal",
    contentType: "text/plain",
    data: "hello",
    plainText: true,
  };

  it("builds a payload for plain-text content", () => {
    const { body, error } = buildUploadBody(base);
    expect(error).toBeUndefined();
    expect(body.title).toBe("Report");
    expect(body.fileName).toBe("report.txt");
    expect(body.dataBase64).toBe(encodeBase64("hello"));
    expect(body.classification).toBe("internal");
  });

  it("passes through base64 content with whitespace stripped", () => {
    const { body } = buildUploadBody({ ...base, plainText: false, data: "aGk=\n  " });
    expect(body.dataBase64).toBe("aGk=");
  });

  it("requires content and a title", () => {
    expect(buildUploadBody({ ...base, data: "  " }).error).toBeTruthy();
    const { body } = buildUploadBody({ ...base, title: "  " });
    expect(body.title).toBe("");
  });

  it("rejects oversized payloads", () => {
    const huge = "A".repeat(MAX_UPLOAD_BASE64_CHARS + 10);
    const result = buildUploadBody({ ...base, plainText: false, data: huge });
    expect(result.error).toMatch(/too large/);
  });

  it("defaults the file name", () => {
    const { body } = buildUploadBody({ ...base, fileName: "" });
    expect(body.fileName).toBe("file");
  });
});

describe("DOCUMENT_CLASSIFICATIONS", () => {
  it("matches the backend allowlist", () => {
    expect(DOCUMENT_CLASSIFICATIONS).toEqual([
      "public",
      "internal",
      "confidential",
      "restricted",
    ]);
  });
});
