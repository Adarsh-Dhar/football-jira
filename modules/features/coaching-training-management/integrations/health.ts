import type { CalendarProvider } from "./calendar/session-calendar.provider.ts";

/**
 * Aggregated integration health. Each provider reports its
 * own status; the module never hard-fails on a degraded
 * provider.
 */
export async function checkIntegrationsHealth(
  providers: { calendar?: CalendarProvider } = {},
): Promise<Record<string, { status: string; detail?: string }>> {
  const result: Record<string, { status: string; detail?: string }> = {};

  if (providers.calendar) {
    const health = await providers.calendar.health();
    result.calendar = {
      status: health.status,
      detail: health.detail,
    };
  } else {
    result.calendar = { status: "unconfigured" };
  }

  return result;
}
