import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /relocation-cases"),
  create: pending("POST /relocation-cases"),
  get: pending("GET /relocation-cases/:id"),
  update: pending("PATCH /relocation-cases/:id"),
};
