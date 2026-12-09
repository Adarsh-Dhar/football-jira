import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /content-calendar"),
  create: pending("POST /content-calendar"),
  get: pending("GET /content-calendar/:id"),
  update: pending("PATCH /content-calendar/:id"),
  approve: pending("POST /content-calendar/:id/approve"),
  reject: pending("POST /content-calendar/:id/reject"),
};
