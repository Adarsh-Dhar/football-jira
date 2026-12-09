import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /fine-fund-entries"),
  create: pending("POST /fine-fund-entries"),
  get: pending("GET /fine-fund-entries/:id"),
  update: pending("PATCH /fine-fund-entries/:id"),
};
