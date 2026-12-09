import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /visa-applications"),
  create: pending("POST /visa-applications"),
  get: pending("GET /visa-applications/:id"),
  update: pending("PATCH /visa-applications/:id"),
};
