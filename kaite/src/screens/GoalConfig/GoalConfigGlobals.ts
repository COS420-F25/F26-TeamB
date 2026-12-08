export const USER_GOALS_KEY: string = 'kaite-user-goals';

export function readUserGoalTitles(storage: Storage): string[] {
    const storedGoals = storage.getItem(USER_GOALS_KEY);
    if (storedGoals === null) {
        return [];
    }

    const parsed: unknown = JSON.parse(storedGoals);
    if (!Array.isArray(parsed)) {
        throw new Error('Stored goals must be an array.');
    }

    return parsed.map((goal: unknown) => {
        if (typeof goal !== 'object' || goal === null || !('title' in goal) || typeof goal.title !== 'string') {
            throw new Error('Stored goal has an invalid format.');
        }
        return goal.title;
    });
}

export interface GoalUpdate {
    updateDesc: string
    completed: Date
}

export interface Goal {
    title: string
    description: string
    created: Date
    updates: GoalUpdate[]
}

export function goalReviver(key: string, value: unknown): unknown {
    if ((key === 'completed' || key === 'created') && typeof value === 'string') {
        const parsed = new Date(value);
        return isNaN(parsed.getTime()) ? value : parsed;
    }
    return value;
}
