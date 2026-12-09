import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /fitness-tests"),
  create: pending("POST /fitness-tests"),
  get: pending("GET /fitness-tests/:id"),
  update: pending("PATCH /fitness-tests/:id"),
};
