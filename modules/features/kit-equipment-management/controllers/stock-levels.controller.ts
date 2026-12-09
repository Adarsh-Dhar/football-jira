import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /stock-levels"),
  create: pending("POST /stock-levels"),
  get: pending("GET /stock-levels/:id"),
  update: pending("PATCH /stock-levels/:id"),
};
