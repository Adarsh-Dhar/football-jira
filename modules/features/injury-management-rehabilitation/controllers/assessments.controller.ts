import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /assessments"),
  create: pending("POST /assessments"),
  get: pending("GET /assessments/:id"),
  update: pending("PATCH /assessments/:id"),
};
