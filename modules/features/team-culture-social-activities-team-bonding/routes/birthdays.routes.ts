import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/birthdays.schemas.ts";
import { controller } from "../controllers/birthdays.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.BirthdaysRead), validateQuery(listQuerySchema), auditAccess({ action: "birthdays.list", resourceType: "birthdays" }), controller.list);
router.post("/", requirePermission(Permission.BirthdaysManage), idempotency(), validateBody(createSchema), auditMutation({ action: "birthdays.create", resourceType: "birthdays" }), controller.create);
router.get("/:id", requirePermission(Permission.BirthdaysRead), validateParams(idParamsSchema), auditAccess({ action: "birthdays.get", resourceType: "birthdays" }), controller.get);
router.patch("/:id", requirePermission(Permission.BirthdaysManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "birthdays.update", resourceType: "birthdays" }), controller.update);

export default router;
