import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /training-loads"),
  create: pending("POST /training-loads"),
  get: pending("GET /training-loads/:id"),
  update: pending("PATCH /training-loads/:id"),
};
