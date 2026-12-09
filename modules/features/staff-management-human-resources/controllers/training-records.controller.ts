import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /training-records"),
  create: pending("POST /training-records"),
  get: pending("GET /training-records/:id"),
  update: pending("PATCH /training-records/:id"),
};
