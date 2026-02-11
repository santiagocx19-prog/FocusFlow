function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addHabit(state, title, frequency) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return state;

  const exists = state.habits.some((habit) => habit.title.toLowerCase() === cleanTitle.toLowerCase());
  if (exists) return state;

  return {
    ...state,
    habits: [
      ...state.habits,
      {
        id: crypto.randomUUID(),
        title: cleanTitle,
        frequency: frequency === 'weekly' ? 'weekly' : 'daily',
        history: []
      }
    ]
  };
}

export function toggleHabitForToday(state, habitId) {
  const today = getTodayKey();

  return {
    ...state,
    habits: state.habits.map((habit) => {
      if (habit.id !== habitId) return habit;

      const hasToday = habit.history.includes(today);
      return {
        ...habit,
        history: hasToday
          ? habit.history.filter((item) => item !== today)
          : [...habit.history, today].sort()
      };
    })
  };
}
