import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/contract-discussions.schemas.ts";
import { controller } from "../controllers/contract-discussions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ContractDiscussionsRead), validateQuery(listQuerySchema), auditAccess({ action: "contract-discussions.list", resourceType: "contract-discussions" }), controller.list);
router.post("/", requirePermission(Permission.ContractDiscussionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "contract-discussions.create", resourceType: "contract-discussions" }), controller.create);
router.get("/:id", requirePermission(Permission.ContractDiscussionsRead), validateParams(idParamsSchema), auditAccess({ action: "contract-discussions.get", resourceType: "contract-discussions" }), controller.get);
router.patch("/:id", requirePermission(Permission.ContractDiscussionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "contract-discussions.update", resourceType: "contract-discussions" }), controller.update);

export default router;
