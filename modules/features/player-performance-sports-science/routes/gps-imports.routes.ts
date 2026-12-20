import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import {
  columnProfileCreateSchema,
  columnProfileParamsSchema,
  columnProfileUpdateSchema,
  commitImportSchema,
  createSchema,
  idParamsSchema,
  listQuerySchema,
  metricsQuerySchema,
  parseCsvSchema,
  providerParamsSchema,
  syncProviderSchema,
  updateSchema,
  upsertMappingSchema,
  validateImportSchema,
} from "../schemas/gps-imports.schemas.ts";
import { controller } from "../controllers/gps-imports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.GpsImportsRead), validateQuery(listQuerySchema), auditAccess({ action: "gps-imports.list", resourceType: "gps-imports" }), controller.list);
router.post("/", requirePermission(Permission.GpsImportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "gps-imports.create", resourceType: "gps-imports" }), controller.create);

// Metric import pipeline: validate a batch, commit it with
// athlete mappings, then read back normalized observations.
// These MUST be registered before /:id so "metrics" and
// "athlete-mappings" are not captured as an id parameter.
router.post("/validate", requirePermission(Permission.GpsImportsManage), validateBody(validateImportSchema), auditAccess({ action: "gps-imports.validate", resourceType: "gps-imports" }), controller.validate);
router.post("/commit", requirePermission(Permission.GpsImportsManage), idempotency(), validateBody(commitImportSchema), auditMutation({ action: "gps-imports.commit", resourceType: "gps-imports" }), controller.commit);
router.get("/metrics", requirePermission(Permission.GpsImportsRead), validateQuery(metricsQuerySchema), auditAccess({ action: "gps-imports.metrics", resourceType: "gps-imports" }), controller.metrics);
router.get("/metrics/aggregate", requirePermission(Permission.GpsImportsRead), auditAccess({ action: "gps-imports.metrics.aggregate", resourceType: "gps-imports" }), controller.aggregateMetric);
router.get("/athlete-mappings", requirePermission(Permission.GpsImportsRead), auditAccess({ action: "gps-imports.mappings.list", resourceType: "gps-imports" }), controller.mappings);
router.post("/athlete-mappings", requirePermission(Permission.GpsImportsManage), idempotency(), validateBody(upsertMappingSchema), auditMutation({ action: "gps-imports.mappings.upsert", resourceType: "gps-imports" }), controller.upsertMapping);

// SCOUT DESK v27: RFC 4180 CSV parsing with per-club column
// profiles, plus provider-ready synchronization status/sync.
// Registered before /:id so literal segments win.
router.post("/parse-csv", requirePermission(Permission.GpsImportsManage), validateBody(parseCsvSchema), auditAccess({ action: "gps-imports.parse-csv", resourceType: "gps-imports" }), controller.parseCsv);
router.get("/column-profiles", requirePermission(Permission.GpsImportsRead), auditAccess({ action: "gps-imports.column-profiles.list", resourceType: "gps-imports" }), controller.listColumnProfiles);
router.post("/column-profiles", requirePermission(Permission.GpsImportsManage), idempotency(), validateBody(columnProfileCreateSchema), auditMutation({ action: "gps-imports.column-profiles.create", resourceType: "gps-imports" }), controller.createColumnProfile);
router.patch("/column-profiles/:id", requirePermission(Permission.GpsImportsManage), validateParams(columnProfileParamsSchema), validateBody(columnProfileUpdateSchema), auditMutation({ action: "gps-imports.column-profiles.update", resourceType: "gps-imports" }), controller.updateColumnProfile);
router.get("/providers", requirePermission(Permission.GpsImportsRead), auditAccess({ action: "gps-imports.providers.list", resourceType: "gps-imports" }), controller.listProviders);
router.post("/providers/:provider/sync", requirePermission(Permission.GpsImportsManage), strictRateLimit, validateParams(providerParamsSchema), validateBody(syncProviderSchema), idempotency(), auditMutation({ action: "gps-imports.providers.sync", resourceType: "gps-imports" }), controller.syncProvider);

router.get("/:id", requirePermission(Permission.GpsImportsRead), validateParams(idParamsSchema), auditAccess({ action: "gps-imports.get", resourceType: "gps-imports" }), controller.get);
router.patch("/:id", requirePermission(Permission.GpsImportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "gps-imports.update", resourceType: "gps-imports" }), controller.update);

export default router;
