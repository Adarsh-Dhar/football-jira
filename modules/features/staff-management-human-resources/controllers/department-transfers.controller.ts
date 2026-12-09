import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /department-transfers"),
  create: pending("POST /department-transfers"),
  get: pending("GET /department-transfers/:id"),
  update: pending("PATCH /department-transfers/:id"),
  approve: pending("POST /department-transfers/:id/approve"),
  reject: pending("POST /department-transfers/:id/reject"),
};
