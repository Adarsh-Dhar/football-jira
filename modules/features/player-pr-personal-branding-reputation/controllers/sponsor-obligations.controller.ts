import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /sponsor-obligations"),
  create: pending("POST /sponsor-obligations"),
  get: pending("GET /sponsor-obligations/:id"),
  update: pending("PATCH /sponsor-obligations/:id"),
};
