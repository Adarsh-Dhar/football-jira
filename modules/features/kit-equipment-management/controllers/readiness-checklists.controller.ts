import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /readiness-checklists"),
  create: pending("POST /readiness-checklists"),
  get: pending("GET /readiness-checklists/:id"),
  update: pending("PATCH /readiness-checklists/:id"),
};
