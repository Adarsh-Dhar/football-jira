import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /leave-requests"),
  create: pending("POST /leave-requests"),
  get: pending("GET /leave-requests/:id"),
  update: pending("PATCH /leave-requests/:id"),
  approve: pending("POST /leave-requests/:id/approve"),
  reject: pending("POST /leave-requests/:id/reject"),
};
