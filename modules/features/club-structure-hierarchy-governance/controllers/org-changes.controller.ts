import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /org-changes"),
  create: pending("POST /org-changes"),
  get: pending("GET /org-changes/:id"),
  update: pending("PATCH /org-changes/:id"),
};
