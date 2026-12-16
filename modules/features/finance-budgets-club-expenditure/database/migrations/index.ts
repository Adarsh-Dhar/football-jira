import { migration as m0 } from "./001_create_fin_budgets.ts";
import { migration as m1 } from "./002_create_fin_budget_lines.ts";
import { migration as m2 } from "./003_create_fin_expenditures.ts";
import { migration as m3 } from "./004_create_fin_purchase_requests.ts";
import { migration as m4 } from "./005_create_fin_suppliers.ts";
import { migration as m5 } from "./006_create_fin_invoices.ts";
import { migration as m6 } from "./007_create_fin_expense_reports.ts";
import { migration as m7 } from "./008_create_fin_fine_fund_ledger.ts";
import { migration as m8 } from "./009_create_fin_financial_reports.ts";
import { migration as m9 } from "./010_create_fin_audit_logs.ts";
import { migration as m10 } from "./011_create_fin_event_outbox.ts";

import { migration as m12 } from "./012_extend_fin_event_outbox.ts";
import { migration as m13 } from "./013_create_fin_payments.ts";
import { migration as m14 } from "./014_add_currency_to_fin_invoices.ts";
import { migration as m15 } from "./015_add_fin_report_data.ts";
import { migration as m16 } from "./016_create_fin_expense_reimbursements.ts";
import { migration as m17 } from "./017_add_currency_to_fin_expense_reports.ts";
import { migration as m18 } from "./018_add_budget_line_to_fin_expenditures.ts";
import { migration as m19 } from "./019_enforce_invoice_currency.ts";
import { migration as m20 } from "./020_add_currency_to_fin_purchase_requests.ts";
import { migration as m21 } from "./021_enforce_fin_payment_currency.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m12, m13, m14, m15, m16, m17, m18, m19, m20, m21];
