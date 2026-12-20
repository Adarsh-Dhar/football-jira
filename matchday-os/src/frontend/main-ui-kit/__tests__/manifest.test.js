import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import YAML from "yaml";

// Offline guard for the things `forge lint` would otherwise catch
// late: broken cross-references between manifest modules, missing
// skill files and manifest/backend route drift. It does NOT replace
// `forge lint` (schema validation needs a Forge login).
const root = resolve(__dirname, "../../../..");
const manifest = YAML.parse(readFileSync(resolve(root, "manifest.yml"), "utf8"));
const m = manifest.modules;
const backendRovo = readFileSync(resolve(root, "../modules/forge/rovo-routes.ts"), "utf8");
const backendEvents = readFileSync(resolve(root, "../modules/forge/jira-events-routes.ts"), "utf8");

const endpoints = new Map(m.endpoint.map((e) => [e.key, e]));
const actions = new Map((m.action || []).map((a) => [a.key, a]));
const skills = new Map((m["rovo:skill"] || []).map((s) => [s.key, s]));
const remotes = new Set(manifest.remotes.map((r) => r.key));

describe("manifest cross-references", () => {
  it("every endpoint targets a declared remote", () => {
    for (const e of endpoints.values()) expect(remotes.has(e.remote), e.key).toBe(true);
  });

  it("every action points at a declared endpoint", () => {
    for (const a of actions.values()) expect(endpoints.has(a.endpoint), a.key).toBe(true);
  });

  it("trigger, panel and agent reference declared modules", () => {
    for (const t of m.trigger) expect(endpoints.has(t.endpoint), t.key).toBe(true);
    for (const p of m["jira:issuePanel"]) {
      expect(endpoints.has(p.resolver.endpoint), p.key).toBe(true);
    }
    const resourceKeys = new Set(manifest.resources.map((r) => r.key));
    for (const p of m["jira:issuePanel"]) {
      expect(resourceKeys.has(p.resource.split("/")[0]), p.key).toBe(true);
    }
    for (const agent of m["rovo:agent"] || []) {
      for (const a of agent.actions) expect(actions.has(a), a).toBe(true);
      for (const s of agent.skills) expect(skills.has(s), s).toBe(true);
    }
    for (const mcp of m["rovo:mcp"] || []) {
      for (const t of mcp.tools) expect(actions.has(t), t).toBe(true);
    }
  });

  it("endpoint keys are unique and short enough", () => {
    expect(new Set(m.endpoint.map((e) => e.key)).size).toBe(m.endpoint.length);
    for (const k of endpoints.keys()) expect(k.length).toBeLessThanOrEqual(23);
  });
});

describe("scout intelligence (SCOUT DESK phase 10)", () => {
  it("declares the Scout Intelligence agent, skills, actions and MCP module", () => {
    expect(m["rovo:agent"]).toHaveLength(1);
    expect(m["rovo:agent"][0].key).toBe("scout-intelligence-agent");
    expect(m["rovo:agent"][0].name).toBe("Scout Intelligence");
    expect(m["rovo:skill"].map((s) => s.key).sort()).toEqual([
      "evaluate-player",
      "positional-recruitment-analyst",
      "prepare-recruitment-recommendation",
      "recruitment-briefing",
      "scout-workload-analyst",
    ]);
    expect(m["rovo:mcp"]).toHaveLength(1);
    expect([...actions.keys()].sort()).toEqual([
      "compare-players",
      "get-player-observations",
      "get-player-profile",
      "get-player-statistics",
      "get-player-videos",
      "get-positional-analysis",
      "get-recruitment-pipeline",
      "get-scouting-reports",
      "get-scouting-shortlist",
      "list-scouting-targets",
      "list-scouting-tasks",
    ]);
  });

  it("declares no matchday Rovo leftovers", () => {
    const agentText = JSON.stringify(m["rovo:agent"]);
    expect(agentText).not.toMatch(/matchday|fixture/i);
    for (const a of actions.values()) {
      expect(a.key).not.toMatch(/fixture|matchweek|competition/i);
    }
    for (const e of endpoints.values()) {
      const path = e.route?.path ?? "";
      expect(path).not.toMatch(/fixture|matchweek|competition/i);
    }
  });

  it("is branded SCOUT DESK, not MATCHDAY", () => {
    expect(m["jira:globalPage"][0].title).toBe("SCOUT DESK");
    expect(m["jira:issuePanel"][0].title).toBe("SCOUT Context");
    expect(JSON.stringify(manifest.modules)).not.toMatch(/MATCHDAY (CONTROL|Context)/);
  });
});

describe("rovo skills", () => {
  it("each skill (if any) has SKILL.md whose name equals its key, and valid tools", () => {
    for (const s of skills.values()) {
      const file = resolve(root, s.source.dir, "SKILL.md");
      expect(existsSync(file), s.key).toBe(true);
      const front = readFileSync(file, "utf8").match(/^---\n([\s\S]*?)\n---/);
      const meta = YAML.parse(front[1]);
      expect(meta.name).toBe(s.key);
      expect(meta.description.length).toBeGreaterThan(20);
      for (const t of s.dependencies.tools) expect(actions.has(t), `${s.key}:${t}`).toBe(true);
    }
  });

  it("skill directories are unique", () => {
    const dirs = [...skills.values()].map((s) => s.source.dir);
    expect(new Set(dirs).size).toBe(dirs.length);
  });
});

describe("approval boundaries", () => {
  it("exposes only read/preview actions (all GET, none mutating by name)", () => {
    for (const a of actions.values()) {
      expect(a.actionVerb, a.key).toBe("GET");
      expect(a.key).not.toMatch(/approve|confirm|sign|create|update|delete|cancel/);
    }
  });

  it("any agent prompt keeps the agent read-only", () => {
    for (const agent of m["rovo:agent"] || []) {
      expect(agent.prompt).toMatch(/read/i);
      expect(agent.prompt).toMatch(/Never/i);
    }
  });
});

describe("manifest and backend stay in sync", () => {
  it("every rovo endpoint path is served by rovo-routes", () => {
    for (const e of endpoints.values()) {
      const path = e.route?.path;
      if (!path?.startsWith("/forge/rovo/")) continue;
      expect(backendRovo.includes(`"${path.replace("/forge", "")}"`), path).toBe(true);
    }
  });

  it("jira event endpoint is served and uses the system token", () => {
    const e = endpoints.get("scout-jira-events");
    expect(e.route.path).toBe("/forge/jira-events");
    expect(e.auth.appSystemToken.enabled).toBe(true);
    expect(backendEvents.includes('"/jira-events"')).toBe(true);
    expect(manifest.permissions.scopes).toContain("read:app-system-token");
  });

  it("declares Rovo app metadata whenever skills/MCP are declared", () => {
    if (!m["rovo:skill"] && !m["rovo:mcp"]) return;
    expect(manifest.app.rovo.tag).toBeTruthy();
    expect(manifest.app.rovo.keywords.length).toBeGreaterThan(0);
  });
});

// Deployment gate: run with DEPLOY_CHECK=1 before `forge deploy`.
describe.skipIf(!process.env.DEPLOY_CHECK)("deployment readiness", () => {
  it("remote baseUrl is a stable HTTPS host (not a tunnel)", () => {
    for (const r of manifest.remotes) {
      expect(r.baseUrl, r.key).toMatch(/^https:\/\//);
      expect(r.baseUrl, r.key).not.toMatch(/ngrok|localtunnel|trycloudflare|localhost|127\.0\.0\.1/);
    }
  });
});
