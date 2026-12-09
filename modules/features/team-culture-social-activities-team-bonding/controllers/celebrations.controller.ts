import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /celebrations"),
  create: pending("POST /celebrations"),
  get: pending("GET /celebrations/:id"),
  update: pending("PATCH /celebrations/:id"),
};
