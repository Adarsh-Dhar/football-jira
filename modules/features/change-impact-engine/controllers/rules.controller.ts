import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /rules"),
  create: pending("POST /rules"),
  get: pending("GET /rules/:id"),
  update: pending("PATCH /rules/:id"),
  approve: pending("POST /rules/:id/approve"),
  reject: pending("POST /rules/:id/reject"),
};
