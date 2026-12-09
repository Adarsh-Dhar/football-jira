import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /staff-assignments"),
  create: pending("POST /staff-assignments"),
  get: pending("GET /staff-assignments/:id"),
  update: pending("PATCH /staff-assignments/:id"),
};
