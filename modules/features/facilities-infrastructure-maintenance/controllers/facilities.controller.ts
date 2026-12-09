import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /facilities"),
  create: pending("POST /facilities"),
  get: pending("GET /facilities/:id"),
  update: pending("PATCH /facilities/:id"),
};
