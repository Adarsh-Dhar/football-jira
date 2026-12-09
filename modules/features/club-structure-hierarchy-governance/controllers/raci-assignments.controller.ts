import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /raci-assignments"),
  create: pending("POST /raci-assignments"),
  get: pending("GET /raci-assignments/:id"),
  update: pending("PATCH /raci-assignments/:id"),
};
