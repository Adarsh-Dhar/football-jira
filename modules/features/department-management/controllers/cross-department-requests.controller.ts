import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /cross-department-requests"),
  create: pending("POST /cross-department-requests"),
  get: pending("GET /cross-department-requests/:id"),
  update: pending("PATCH /cross-department-requests/:id"),
};
