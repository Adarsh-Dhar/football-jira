import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /workload-concerns"),
  create: pending("POST /workload-concerns"),
  get: pending("GET /workload-concerns/:id"),
  update: pending("PATCH /workload-concerns/:id"),
};
