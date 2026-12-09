import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /training-courses"),
  create: pending("POST /training-courses"),
  get: pending("GET /training-courses/:id"),
  update: pending("PATCH /training-courses/:id"),
};
