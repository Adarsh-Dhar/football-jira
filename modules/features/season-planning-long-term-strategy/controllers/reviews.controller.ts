import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /reviews"),
  create: pending("POST /reviews"),
  get: pending("GET /reviews/:id"),
  update: pending("PATCH /reviews/:id"),
  complete: pending("POST /reviews/:id/complete"),
};
