import { calculateAge } from "../date/age.utils.ts";

export interface AcademyAgeGroup {
  id: string;
  name: string;
  minimumAge: number;
  maximumAge: number;
}

export interface AgeGroupCandidate {
  age: number;
  group: AcademyAgeGroup | null;
}

export function calculateAgeGroupCandidate(input: {
  dateOfBirth: string | Date;
  cutoffDate: string | Date;
  groups: readonly AcademyAgeGroup[];
}): AgeGroupCandidate {
  const age = calculateAge(
    input.dateOfBirth,
    input.cutoffDate,
  );

  const matches = input.groups.filter(
    (group) =>
      age >= group.minimumAge &&
      age <= group.maximumAge,
  );

  if (matches.length > 1) {
    throw new Error(
      "Age group configuration overlaps for this age",
    );
  }

  return {
    age,
    group: matches[0] ?? null,
  };
}
