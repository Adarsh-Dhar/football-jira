import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /coordination-tasks"),
  create: pending("POST /coordination-tasks"),
  get: pending("GET /coordination-tasks/:id"),
  update: pending("PATCH /coordination-tasks/:id"),
};
