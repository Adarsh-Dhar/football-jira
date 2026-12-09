import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /eligibility-checks"),
  create: pending("POST /eligibility-checks"),
  get: pending("GET /eligibility-checks/:id"),
  update: pending("PATCH /eligibility-checks/:id"),
};
