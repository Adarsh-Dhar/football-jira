import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /competition-registrations"),
  create: pending("POST /competition-registrations"),
  get: pending("GET /competition-registrations/:id"),
  update: pending("PATCH /competition-registrations/:id"),
};
