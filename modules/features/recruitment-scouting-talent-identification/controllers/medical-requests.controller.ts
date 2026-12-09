import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /medical-requests"),
  create: pending("POST /medical-requests"),
  get: pending("GET /medical-requests/:id"),
  update: pending("PATCH /medical-requests/:id"),
};
