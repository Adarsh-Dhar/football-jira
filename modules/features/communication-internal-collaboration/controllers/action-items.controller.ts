import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /action-items"),
  create: pending("POST /action-items"),
  get: pending("GET /action-items/:id"),
  update: pending("PATCH /action-items/:id"),
  complete: pending("POST /action-items/:id/complete"),
};
