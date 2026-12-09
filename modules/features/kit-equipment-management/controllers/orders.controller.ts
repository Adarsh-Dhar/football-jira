import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /orders"),
  create: pending("POST /orders"),
  get: pending("GET /orders/:id"),
  update: pending("PATCH /orders/:id"),
  approve: pending("POST /orders/:id/approve"),
  reject: pending("POST /orders/:id/reject"),
};
