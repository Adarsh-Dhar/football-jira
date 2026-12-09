import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /training-groups"),
  create: pending("POST /training-groups"),
  get: pending("GET /training-groups/:id"),
  update: pending("PATCH /training-groups/:id"),
};
