import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /fine-fund-ledger"),
  create: pending("POST /fine-fund-ledger"),
  get: pending("GET /fine-fund-ledger/:id"),
  update: pending("PATCH /fine-fund-ledger/:id"),
};
