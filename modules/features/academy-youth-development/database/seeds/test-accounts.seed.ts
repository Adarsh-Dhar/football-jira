import type { Seed } from "./seed.types.ts";

/**
 * Test accounts are owned by the external identity provider,
 * not this database - this seed intentionally inserts nothing.
 * Academy-side test fixtures (players, consents, sessions)
 * belong in tests/fixtures and are created per-test.
 */
export const seed: Seed = {
  id: "test-accounts",
  name: "Test accounts (identity provider owned)",
  statements: () => [],
};
