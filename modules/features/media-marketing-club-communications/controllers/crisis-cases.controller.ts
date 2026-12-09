import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /crisis-cases"),
  create: pending("POST /crisis-cases"),
  get: pending("GET /crisis-cases/:id"),
  update: pending("PATCH /crisis-cases/:id"),
  resolve: pending("POST /crisis-cases/:id/resolve"),
};
