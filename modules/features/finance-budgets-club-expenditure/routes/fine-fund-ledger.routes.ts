import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/fine-fund-ledger.schemas.ts";
import { controller } from "../controllers/fine-fund-ledger.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FineFundLedgerRead), validateQuery(listQuerySchema), auditAccess({ action: "fine-fund-ledger.list", resourceType: "fine-fund-ledger" }), controller.list);
router.post("/", requirePermission(Permission.FineFundLedgerManage), idempotency(), validateBody(createSchema), auditMutation({ action: "fine-fund-ledger.create", resourceType: "fine-fund-ledger" }), controller.create);
router.get("/:id", requirePermission(Permission.FineFundLedgerRead), validateParams(idParamsSchema), auditAccess({ action: "fine-fund-ledger.get", resourceType: "fine-fund-ledger" }), controller.get);
router.patch("/:id", requirePermission(Permission.FineFundLedgerManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "fine-fund-ledger.update", resourceType: "fine-fund-ledger" }), controller.update);

export default router;
