export type DevelopmentGoalStatus =
  | "not_started"
  | "in_progress"
  | "completed"
  | "blocked";

export interface DevelopmentGoal {
  id: string;
  status: DevelopmentGoalStatus;
  weight?: number;
}

export interface DevelopmentProgress {
  totalGoals: number;
  completedGoals: number;
  remainingGoals: number;
  percentage: number;
}

export function calculateDevelopmentProgress(
  goals: readonly DevelopmentGoal[],
): DevelopmentProgress {
  const totalWeight = goals.reduce(
    (total, goal) => total + (goal.weight ?? 1),
    0,
  );

  const completedWeight = goals.reduce(
    (total, goal) =>
      total +
      (goal.status === "completed"
        ? goal.weight ?? 1
        : 0),
    0,
  );

  const completedGoals = goals.filter(
    (goal) => goal.status === "completed",
  ).length;

  return {
    totalGoals: goals.length,
    completedGoals,
    remainingGoals: goals.length - completedGoals,
    percentage:
      totalWeight === 0
        ? 0
        : Math.round(
            (completedWeight / totalWeight) * 1000,
          ) / 10,
  };
}
