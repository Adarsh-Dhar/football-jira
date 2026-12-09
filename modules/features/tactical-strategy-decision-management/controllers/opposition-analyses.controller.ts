import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /opposition-analyses"),
  create: pending("POST /opposition-analyses"),
  get: pending("GET /opposition-analyses/:id"),
  update: pending("PATCH /opposition-analyses/:id"),
};
