import { EventRegistry } from "../event-registry.ts";
import { CMD_EVENT_NAMES } from "../event-names.ts";
import type { CommandCentreDomainEvent } from "../event.types.ts";

export interface ReportingEffects {
  generate(event: CommandCentreDomainEvent): Promise<void>;
}

/**
 * Reacts to cmd.report.requested by generating the report
 * payload and marking the row generated (or failed). The
 * reports.requested-report-processing job covers reports
 * whose event was never delivered.
 */
export function registerReportingHandlers(
  registry: EventRegistry,
  effects: ReportingEffects,
): () => void {
  const removers = [
    registry.register(
      CMD_EVENT_NAMES.reports.requested,
      effects.generate,
    ),
  ];

  return () => removers.forEach((remove) => remove());
}
