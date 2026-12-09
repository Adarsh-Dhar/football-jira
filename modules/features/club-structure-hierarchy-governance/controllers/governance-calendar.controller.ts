import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /governance-calendar"),
  create: pending("POST /governance-calendar"),
  get: pending("GET /governance-calendar/:id"),
  update: pending("PATCH /governance-calendar/:id"),
};
