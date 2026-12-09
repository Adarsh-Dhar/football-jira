import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /disciplinary-notices"),
  create: pending("POST /disciplinary-notices"),
  get: pending("GET /disciplinary-notices/:id"),
  update: pending("PATCH /disciplinary-notices/:id"),
};
