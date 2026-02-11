export function createInitialState() {
  return {
    tasks: [],
    projects: [
      {
        id: 'inbox',
        name: 'General'
      }
    ],
    habits: [],
    difficulty: 'normal',
    stats: {
      total: 0,
      completed: 0,
      open: 0,
      completionRate: 0,
      overdue: 0,
      dueToday: 0,
      dueSoon: 0,
      completedToday: 0,
      highPriorityOpen: 0
    },
    streak: {
      current: 0,
      best: 0
    },
    advancedStreak: {
      current: 0,
      best: 0,
      upToYesterday: 0,
      atRisk: false
    },
    weekly: [],
    suggestions: [],
    pomodoro: {
      mode: 'work',
      isRunning: false,
      workMinutes: 25,
      breakMinutes: 5,
      secondsLeft: 25 * 60,
      sessionsCompleted: 0,
      sessionsLog: []
    }
  };
}

export function setState(state, patch) {
  return { ...state, ...patch };
}
