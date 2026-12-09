import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /production-requests"),
  create: pending("POST /production-requests"),
  get: pending("GET /production-requests/:id"),
  update: pending("PATCH /production-requests/:id"),
};
