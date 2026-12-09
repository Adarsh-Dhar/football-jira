import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /appeals"),
  create: pending("POST /appeals"),
  get: pending("GET /appeals/:id"),
  update: pending("PATCH /appeals/:id"),
  approve: pending("POST /appeals/:id/approve"),
  reject: pending("POST /appeals/:id/reject"),
};
