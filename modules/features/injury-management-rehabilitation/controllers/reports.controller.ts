import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /reports"),
  create: pending("POST /reports"),
  get: pending("GET /reports/:id"),
  update: pending("PATCH /reports/:id"),
};
