import { toValidDate } from "./date.utils.ts";

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function calculateAge(
  dateOfBirth: string | Date,
  asOf: string | Date = new Date(),
): number {
  const dob = toValidDate(dateOfBirth);
  const reference = toValidDate(asOf);

  let age =
    reference.getUTCFullYear() -
    dob.getUTCFullYear();

  const birthdayMonth = dob.getUTCMonth();
  const birthdayDay = Math.min(
    dob.getUTCDate(),
    daysInMonth(reference.getUTCFullYear(), birthdayMonth + 1),
  );

  const birthdayHasPassed =
    reference.getUTCMonth() > birthdayMonth ||
    (
      reference.getUTCMonth() === birthdayMonth &&
      reference.getUTCDate() >= birthdayDay
    );

  if (!birthdayHasPassed) age -= 1;

  if (age < 0) {
    throw new Error("Date of birth is in the future");
  }

  return age;
}

export function isAdult(
  dateOfBirth: string | Date,
  asOf: string | Date = new Date(),
): boolean {
  return calculateAge(dateOfBirth, asOf) >= 18;
}
