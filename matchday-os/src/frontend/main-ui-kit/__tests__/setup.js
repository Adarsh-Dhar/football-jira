import { vi } from "vitest";

// The Forge Custom UI bridge only exists inside an Atlassian product.
// Stub it so frontend modules can be imported in unit tests.
vi.mock("@forge/bridge", () => ({
  invokeRemote: vi.fn(async () => ({ status: 200, body: {} })),
  requestJira: vi.fn(),
  rovo: {
    open: vi.fn(async () => {}),
    isEnabled: vi.fn(async () => false),
  },
  view: {
    submit: vi.fn(),
    close: vi.fn(),
    getContext: vi.fn(async () => ({ siteUrl: "https://club.atlassian.net" })),
  },
}));
