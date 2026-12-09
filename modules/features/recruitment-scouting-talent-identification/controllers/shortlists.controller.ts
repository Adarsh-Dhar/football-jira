import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /shortlists"),
  create: pending("POST /shortlists"),
  get: pending("GET /shortlists/:id"),
  update: pending("PATCH /shortlists/:id"),
};
