import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /dietary-requirements"),
  create: pending("POST /dietary-requirements"),
  get: pending("GET /dietary-requirements/:id"),
  update: pending("PATCH /dietary-requirements/:id"),
};
