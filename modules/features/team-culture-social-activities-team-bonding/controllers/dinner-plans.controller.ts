import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /dinner-plans"),
  create: pending("POST /dinner-plans"),
  get: pending("GET /dinner-plans/:id"),
  update: pending("PATCH /dinner-plans/:id"),
};
