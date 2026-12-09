import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /decisions"),
  create: pending("POST /decisions"),
  get: pending("GET /decisions/:id"),
  update: pending("PATCH /decisions/:id"),
  approve: pending("POST /decisions/:id/approve"),
  reject: pending("POST /decisions/:id/reject"),
};
