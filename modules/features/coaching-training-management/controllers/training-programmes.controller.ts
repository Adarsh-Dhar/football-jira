import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /training-programmes"),
  create: pending("POST /training-programmes"),
  get: pending("GET /training-programmes/:id"),
  update: pending("PATCH /training-programmes/:id"),
};
