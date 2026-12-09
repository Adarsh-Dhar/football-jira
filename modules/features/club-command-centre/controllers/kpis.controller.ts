import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /kpis"),
  create: pending("POST /kpis"),
  get: pending("GET /kpis/:id"),
  update: pending("PATCH /kpis/:id"),
};
