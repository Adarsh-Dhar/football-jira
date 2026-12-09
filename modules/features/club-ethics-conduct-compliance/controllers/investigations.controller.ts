import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /investigations"),
  create: pending("POST /investigations"),
  get: pending("GET /investigations/:id"),
  update: pending("PATCH /investigations/:id"),
};
