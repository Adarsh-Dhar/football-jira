import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /workload-alerts"),
  create: pending("POST /workload-alerts"),
  get: pending("GET /workload-alerts/:id"),
  update: pending("PATCH /workload-alerts/:id"),
};
