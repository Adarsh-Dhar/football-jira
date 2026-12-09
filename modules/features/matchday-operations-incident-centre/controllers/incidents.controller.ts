import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /incidents"),
  create: pending("POST /incidents"),
  get: pending("GET /incidents/:id"),
  update: pending("PATCH /incidents/:id"),
  resolve: pending("POST /incidents/:id/resolve"),
};
