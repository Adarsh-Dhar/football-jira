import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /registrations"),
  create: pending("POST /registrations"),
  get: pending("GET /registrations/:id"),
  update: pending("PATCH /registrations/:id"),
  submit: pending("POST /registrations/:id/submit"),
};
