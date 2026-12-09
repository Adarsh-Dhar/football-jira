import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /checklists"),
  create: pending("POST /checklists"),
  get: pending("GET /checklists/:id"),
  update: pending("PATCH /checklists/:id"),
};
