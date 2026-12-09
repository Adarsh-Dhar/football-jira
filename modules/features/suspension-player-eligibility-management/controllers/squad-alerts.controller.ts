import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /squad-alerts"),
  create: pending("POST /squad-alerts"),
  get: pending("GET /squad-alerts/:id"),
  update: pending("PATCH /squad-alerts/:id"),
};
