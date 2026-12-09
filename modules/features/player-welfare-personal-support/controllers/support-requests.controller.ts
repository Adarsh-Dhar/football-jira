import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /support-requests"),
  create: pending("POST /support-requests"),
  get: pending("GET /support-requests/:id"),
  update: pending("PATCH /support-requests/:id"),
};
