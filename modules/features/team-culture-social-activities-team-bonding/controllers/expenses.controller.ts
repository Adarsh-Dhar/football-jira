import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /expenses"),
  create: pending("POST /expenses"),
  get: pending("GET /expenses/:id"),
  update: pending("PATCH /expenses/:id"),
};
