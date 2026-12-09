import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /sanctions"),
  create: pending("POST /sanctions"),
  get: pending("GET /sanctions/:id"),
  update: pending("PATCH /sanctions/:id"),
  approve: pending("POST /sanctions/:id/approve"),
  reject: pending("POST /sanctions/:id/reject"),
};
