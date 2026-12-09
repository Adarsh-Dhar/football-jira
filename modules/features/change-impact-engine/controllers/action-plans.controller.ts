import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /action-plans"),
  create: pending("POST /action-plans"),
  get: pending("GET /action-plans/:id"),
  update: pending("PATCH /action-plans/:id"),
};
