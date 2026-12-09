import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /impact-assessments"),
  create: pending("POST /impact-assessments"),
  get: pending("GET /impact-assessments/:id"),
  update: pending("PATCH /impact-assessments/:id"),
};
