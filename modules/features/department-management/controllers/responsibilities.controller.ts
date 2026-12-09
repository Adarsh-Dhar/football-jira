import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /responsibilities"),
  create: pending("POST /responsibilities"),
  get: pending("GET /responsibilities/:id"),
  update: pending("PATCH /responsibilities/:id"),
};
