import { budgetLinesJobs } from "./budget-lines/index.ts";
import { budgetsJobs } from "./budgets/index.ts";
import { expendituresJobs } from "./expenditures/index.ts";
import { expenseReportsJobs } from "./expense-reports/index.ts";
import { financialReportsJobs } from "./financial-reports/index.ts";
import { fineFundLedgerJobs } from "./fine-fund-ledger/index.ts";
import { invoicesJobs } from "./invoices/index.ts";
import { purchaseRequestsJobs } from "./purchase-requests/index.ts";
import { suppliersJobs } from "./suppliers/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const finJobRegistry = [
  ...budgetLinesJobs,
  ...budgetsJobs,
  ...expendituresJobs,
  ...expenseReportsJobs,
  ...financialReportsJobs,
  ...fineFundLedgerJobs,
  ...invoicesJobs,
  ...purchaseRequestsJobs,
  ...suppliersJobs,
  ...maintenanceJobs,
] as const;

export type FinJob = (typeof finJobRegistry)[number];

export type FinJobId = FinJob["id"];

export type FinJobTask = FinJob["task"];

export const FIN_JOB_COUNT = finJobRegistry.length;

const jobIds = new Set<string>();

for (const job of finJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate fin job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getFinJobById(
  id: string,
): FinJob | undefined {
  return finJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getFinJobsByCategory(
  category: FinJob["category"],
): FinJob[] {
  return finJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledFinJobs(): FinJob[] {
  return finJobRegistry.filter(
    (job) => job.enabled,
  );
}
