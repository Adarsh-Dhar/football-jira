import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /offboarding-tasks"),
  create: pending("POST /offboarding-tasks"),
  get: pending("GET /offboarding-tasks/:id"),
  update: pending("PATCH /offboarding-tasks/:id"),
};
