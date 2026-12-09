import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /suspensions"),
  create: pending("POST /suspensions"),
  get: pending("GET /suspensions/:id"),
  update: pending("PATCH /suspensions/:id"),
};
