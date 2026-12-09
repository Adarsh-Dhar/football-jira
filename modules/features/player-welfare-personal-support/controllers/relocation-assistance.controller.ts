import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /relocation-assistance"),
  create: pending("POST /relocation-assistance"),
  get: pending("GET /relocation-assistance/:id"),
  update: pending("PATCH /relocation-assistance/:id"),
};
