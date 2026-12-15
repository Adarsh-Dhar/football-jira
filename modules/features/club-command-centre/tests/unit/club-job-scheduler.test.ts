import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ClubJobScheduler,
  createClubIdResolver,
  parseClubIds,
  scheduledClubIds,
} from "../../../../club-job-scheduler.ts";
import { getClubId } from "../../../../shared/database/context.ts";

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const C = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

const quiet = { info() {}, warn() {}, error() {} };

describe("scheduledClubIds", () => {
  it("reads several clubs from CLUB_IDS and CLUB_ID, deduplicated", () => {
    const ids = scheduledClubIds({
      CLUB_IDS: `${A}, ${B}\n${A}`,
      CLUB_ID: C,
      NODE_ENV: "production",
    } as NodeJS.ProcessEnv);
    assert.deepEqual(ids, [A, B, C]);
  });

  it("ignores invalid ids and returns none in production when unset", () => {
    assert.deepEqual(parseClubIds("nope, 123"), []);
    assert.deepEqual(
      scheduledClubIds({ NODE_ENV: "production" } as NodeJS.ProcessEnv),
      [],
    );
  });
});

describe("createClubIdResolver", () => {
  it("merges configured and discovered clubs", async () => {
    const resolve = createClubIdResolver([A], async () => [B, A], quiet);
    assert.deepEqual(await resolve(), [A, B]);
  });

  it("falls back to configured clubs when discovery fails", async () => {
    const resolve = createClubIdResolver(
      [A],
      async () => {
        throw new Error("db down");
      },
      quiet,
    );
    assert.deepEqual(await resolve(), [A]);
  });
});

describe("ClubJobScheduler", () => {
  it("runs a job once per club in that club's context, isolating failures", async () => {
    const seen: (string | undefined)[] = [];
    const system = {
      getAllJobs: () => [
        { id: "job", enabled: true, runOnStart: true, intervalMs: 60_000 },
      ],
      async runNow() {
        seen.push(getClubId());
        if (getClubId() === A) throw new Error("club A is broken");
        return { status: "completed" };
      },
    };

    const scheduler = new ClubJobScheduler(
      new Map([["module", system]]),
      async () => [A, B, C],
      { logger: quiet, pollingIntervalMs: 100 },
    );
    scheduler.start();
    await new Promise((resolve) => setTimeout(resolve, 300));
    scheduler.stop();

    assert.deepEqual(seen.slice(0, 3), [A, B, C]);
  });
});
