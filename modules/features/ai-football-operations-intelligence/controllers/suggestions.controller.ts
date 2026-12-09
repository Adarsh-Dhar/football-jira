import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /suggestions"),
  create: pending("POST /suggestions"),
  get: pending("GET /suggestions/:id"),
  update: pending("PATCH /suggestions/:id"),
  accept: pending("POST /suggestions/:id/accept"),
  reject: pending("POST /suggestions/:id/reject"),
};
