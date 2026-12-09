import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /policies"),
  create: pending("POST /policies"),
  get: pending("GET /policies/:id"),
  update: pending("PATCH /policies/:id"),
  approve: pending("POST /policies/:id/approve"),
  reject: pending("POST /policies/:id/reject"),
};
