import "dotenv/config";
import { checkAcademyIntegrationsHealth } from "../features/academy-youth-development/integrations/health.ts";

const r = await checkAcademyIntegrationsHealth();
console.table(
  r.results.filter((x) =>
    /polar|football|wearab|competition/i.test(x.provider),
  ),
);
console.log(`overall healthy: ${r.healthy}`);
