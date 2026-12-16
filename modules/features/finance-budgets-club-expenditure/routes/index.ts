import { Router } from "express";
import budgetsRoutes from "./budgets.routes.ts";
import budgetLinesRoutes from "./budget-lines.routes.ts";
import expendituresRoutes from "./expenditures.routes.ts";
import purchaseRequestsRoutes from "./purchase-requests.routes.ts";
import suppliersRoutes from "./suppliers.routes.ts";
import invoicesRoutes from "./invoices.routes.ts";
import paymentsRoutes from "./payments.routes.ts";
import expenseReportsRoutes from "./expense-reports.routes.ts";
import reimbursementsRoutes from "./reimbursements.routes.ts";
import fineFundLedgerRoutes from "./fine-fund-ledger.routes.ts";
import financialReportsRoutes from "./financial-reports.routes.ts";
import financialOverviewRoutes from "./financial-overview.routes.ts";

const router = Router();
router.use("/budgets", budgetsRoutes);
router.use("/budget-lines", budgetLinesRoutes);
router.use("/expenditures", expendituresRoutes);
router.use("/purchase-requests", purchaseRequestsRoutes);
router.use("/suppliers", suppliersRoutes);
router.use("/invoices", paymentsRoutes);
router.use("/invoices", invoicesRoutes);
router.use("/expense-reports", expenseReportsRoutes);
router.use("/expense-reports", reimbursementsRoutes);
router.use("/fine-fund-ledger", fineFundLedgerRoutes);
router.use("/financial-reports", financialReportsRoutes);
router.use("/overview", financialOverviewRoutes);

export default router;
