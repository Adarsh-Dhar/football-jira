import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /repair-requests"),
  create: pending("POST /repair-requests"),
  get: pending("GET /repair-requests/:id"),
  update: pending("PATCH /repair-requests/:id"),
};
