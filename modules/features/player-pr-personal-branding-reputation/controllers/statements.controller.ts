import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /statements"),
  create: pending("POST /statements"),
  get: pending("GET /statements/:id"),
  update: pending("PATCH /statements/:id"),
  approve: pending("POST /statements/:id/approve"),
  reject: pending("POST /statements/:id/reject"),
};
