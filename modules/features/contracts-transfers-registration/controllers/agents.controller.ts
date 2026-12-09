import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /agents"),
  create: pending("POST /agents"),
  get: pending("GET /agents/:id"),
  update: pending("PATCH /agents/:id"),
};
