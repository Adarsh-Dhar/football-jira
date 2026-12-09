import { Router } from "express";
import contractsRoutes from "./contracts.routes.ts";
import renewalsRoutes from "./renewals.routes.ts";
import loansRoutes from "./loans.routes.ts";
import transfersRoutes from "./transfers.routes.ts";
import registrationsRoutes from "./registrations.routes.ts";
import transferWindowsRoutes from "./transfer-windows.routes.ts";
import agentsRoutes from "./agents.routes.ts";
import obligationsRoutes from "./obligations.routes.ts";
import workPermitsRoutes from "./work-permits.routes.ts";

const router = Router();
router.use("/contracts", contractsRoutes);
router.use("/renewals", renewalsRoutes);
router.use("/loans", loansRoutes);
router.use("/transfers", transfersRoutes);
router.use("/registrations", registrationsRoutes);
router.use("/transfer-windows", transferWindowsRoutes);
router.use("/agents", agentsRoutes);
router.use("/obligations", obligationsRoutes);
router.use("/work-permits", workPermitsRoutes);

export default router;
