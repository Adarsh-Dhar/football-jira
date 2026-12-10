import type { WorkflowStep } from "../types/index.ts";

/**
 * Normalise a template's raw steps payload into ordered steps.
 * Steps without a key are dropped; `order` falls back to the
 * array position so insertion order is preserved.
 */
export function orderedSteps(
  steps: readonly WorkflowStep[] | unknown,
): WorkflowStep[] {
  const list = Array.isArray(steps) ? steps : [];

  return list
    .filter(
      (step): step is WorkflowStep =>
        Boolean(step) &&
        typeof step === "object" &&
        typeof (step as WorkflowStep).key === "string" &&
        (step as WorkflowStep).key.trim().length > 0,
    )
    .map((step, index) => ({
      ...step,
      order: typeof step.order === "number" ? step.order : index,
    }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
