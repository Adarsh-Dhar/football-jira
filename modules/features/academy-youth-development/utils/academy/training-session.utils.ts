import { toValidDate } from "../date/date.utils.ts";

export interface TrainingSessionTime {
  startsAt: string | Date;
  endsAt: string | Date;
}

export function getTrainingDurationMinutes(
  session: TrainingSessionTime,
): number {
  const start = toValidDate(session.startsAt);
  const end = toValidDate(session.endsAt);

  const duration = end.getTime() - start.getTime();

  if (duration <= 0) {
    throw new Error(
      "Training session end must be after its start",
    );
  }

  return Math.round(duration / 60_000);
}

export function isTrainingSessionUpcoming(
  session: TrainingSessionTime,
  now: string | Date = new Date(),
): boolean {
  return (
    toValidDate(session.startsAt).getTime() >
    toValidDate(now).getTime()
  );
}

export function hasTrainingSessionStarted(
  session: TrainingSessionTime,
  now: string | Date = new Date(),
): boolean {
  const current = toValidDate(now).getTime();

  return (
    current >= toValidDate(session.startsAt).getTime() &&
    current < toValidDate(session.endsAt).getTime()
  );
}
