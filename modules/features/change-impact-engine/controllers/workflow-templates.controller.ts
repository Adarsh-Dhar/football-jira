import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /workflow-templates"),
  create: pending("POST /workflow-templates"),
  get: pending("GET /workflow-templates/:id"),
  update: pending("PATCH /workflow-templates/:id"),
};
