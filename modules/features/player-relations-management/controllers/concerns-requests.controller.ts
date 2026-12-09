import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /concerns-requests"),
  create: pending("POST /concerns-requests"),
  get: pending("GET /concerns-requests/:id"),
  update: pending("PATCH /concerns-requests/:id"),
};
