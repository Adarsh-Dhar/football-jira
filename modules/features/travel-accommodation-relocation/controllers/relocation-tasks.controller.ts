import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /relocation-tasks"),
  create: pending("POST /relocation-tasks"),
  get: pending("GET /relocation-tasks/:id"),
  update: pending("PATCH /relocation-tasks/:id"),
};
