import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /session-plans"),
  create: pending("POST /session-plans"),
  get: pending("GET /session-plans/:id"),
  update: pending("PATCH /session-plans/:id"),
  approve: pending("POST /session-plans/:id/approve"),
  reject: pending("POST /session-plans/:id/reject"),
};
