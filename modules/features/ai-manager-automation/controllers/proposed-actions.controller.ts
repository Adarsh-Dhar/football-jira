import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /proposed-actions"),
  create: pending("POST /proposed-actions"),
  get: pending("GET /proposed-actions/:id"),
  update: pending("PATCH /proposed-actions/:id"),
  approve: pending("POST /proposed-actions/:id/approve"),
  reject: pending("POST /proposed-actions/:id/reject"),
};
