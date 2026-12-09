import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /role-assignments"),
  create: pending("POST /role-assignments"),
  get: pending("GET /role-assignments/:id"),
  update: pending("PATCH /role-assignments/:id"),
};
