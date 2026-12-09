import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /checklist-items"),
  create: pending("POST /checklist-items"),
  get: pending("GET /checklist-items/:id"),
  update: pending("PATCH /checklist-items/:id"),
  complete: pending("POST /checklist-items/:id/complete"),
};
