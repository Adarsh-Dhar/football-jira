import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /workflow-runs"),
  create: pending("POST /workflow-runs"),
  get: pending("GET /workflow-runs/:id"),
  update: pending("PATCH /workflow-runs/:id"),
};
