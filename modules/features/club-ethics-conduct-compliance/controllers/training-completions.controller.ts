import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /training-completions"),
  create: pending("POST /training-completions"),
  get: pending("GET /training-completions/:id"),
  update: pending("PATCH /training-completions/:id"),
};
