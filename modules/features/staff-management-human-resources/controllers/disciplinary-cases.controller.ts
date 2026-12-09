import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /disciplinary-cases"),
  create: pending("POST /disciplinary-cases"),
  get: pending("GET /disciplinary-cases/:id"),
  update: pending("PATCH /disciplinary-cases/:id"),
};
