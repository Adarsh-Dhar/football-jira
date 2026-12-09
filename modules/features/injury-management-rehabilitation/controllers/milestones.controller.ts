import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /milestones"),
  create: pending("POST /milestones"),
  get: pending("GET /milestones/:id"),
  update: pending("PATCH /milestones/:id"),
};
