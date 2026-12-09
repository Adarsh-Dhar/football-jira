import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /coach-assignments"),
  create: pending("POST /coach-assignments"),
  get: pending("GET /coach-assignments/:id"),
  update: pending("PATCH /coach-assignments/:id"),
};
