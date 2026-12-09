import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /transfer-windows"),
  create: pending("POST /transfer-windows"),
  get: pending("GET /transfer-windows/:id"),
  update: pending("PATCH /transfer-windows/:id"),
};
