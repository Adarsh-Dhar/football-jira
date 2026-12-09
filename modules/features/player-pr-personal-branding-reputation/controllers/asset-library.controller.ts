import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /asset-library"),
  create: pending("POST /asset-library"),
  get: pending("GET /asset-library/:id"),
  update: pending("PATCH /asset-library/:id"),
};
