function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPreviousDateKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);
  return getDateKey(date);
}

function getDaysToDue(dueDateKey) {
  if (!dueDateKey) return null;
  const [year, month, day] = dueDateKey.split('-').map(Number);
  const due = new Date(year, month - 1, day);
  const now = new Date();
  due.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  return Math.floor((due.getTime() - now.getTime()) / 86400000);
}

function longestConsecutive(dateSet) {
  if (dateSet.size === 0) return 0;

  const sorted = [...dateSet].sort();
  let best = 1;
  let running = 1;

  for (let i = 1; i < sorted.length; i += 1) {
    const expected = getPreviousDateKey(sorted[i]);
    if (sorted[i - 1] === expected) {
      running += 1;
      if (running > best) best = running;
    } else {
      running = 1;
    }
  }

  return best;
}

export function calculateStats(tasks) {
  const today = getDateKey(new Date());

  const total = tasks.length;
  const completed = tasks.filter((task) => task.done).length;
  const open = total - completed;
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

  let overdue = 0;
  let dueToday = 0;
  let dueSoon = 0;
  let highPriorityOpen = 0;
  let completedToday = 0;

  tasks.forEach((task) => {
    if (!task.done && task.priority === 'alta') highPriorityOpen += 1;
    if (task.completedAt === today) completedToday += 1;
    if (task.done || !task.dueDate) return;

    const daysToDue = getDaysToDue(task.dueDate);
    if (daysToDue === null) return;

    if (daysToDue < 0) overdue += 1;
    if (daysToDue === 0) dueToday += 1;
    if (daysToDue >= 0 && daysToDue <= 2) dueSoon += 1;
  });

  return { total, completed, open, completionRate, overdue, dueToday, dueSoon, completedToday, highPriorityOpen };
}

export function calculateStreak(tasks) {
  const completionDates = new Set(tasks.filter((task) => task.completedAt).map((task) => task.completedAt));
  if (completionDates.size === 0) return { current: 0, best: 0 };

  let current = 0;
  let cursor = getDateKey(new Date());
  while (completionDates.has(cursor)) {
    current += 1;
    cursor = getPreviousDateKey(cursor);
  }

  return { current, best: longestConsecutive(completionDates) };
}

export function calculateAdvancedStreak(tasks, habits) {
  const activityDates = new Set();
  tasks.forEach((task) => task.completedAt && activityDates.add(task.completedAt));
  habits.forEach((habit) => habit.history.forEach((dateKey) => activityDates.add(dateKey)));

  if (activityDates.size === 0) return { current: 0, best: 0, upToYesterday: 0, atRisk: false };

  const today = getDateKey(new Date());
  const yesterday = getPreviousDateKey(today);

  let current = 0;
  let cursor = today;
  while (activityDates.has(cursor)) {
    current += 1;
    cursor = getPreviousDateKey(cursor);
  }

  let upToYesterday = 0;
  cursor = yesterday;
  while (activityDates.has(cursor)) {
    upToYesterday += 1;
    cursor = getPreviousDateKey(cursor);
  }

  return {
    current,
    best: longestConsecutive(activityDates),
    upToYesterday,
    atRisk: !activityDates.has(today) && activityDates.has(yesterday)
  };
}

export function calculateWeeklyProductivity(tasks, sessionsLog = []) {
  const dayKeys = [];
  const now = new Date();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(now);
    day.setDate(now.getDate() - offset);
    dayKeys.push(getDateKey(day));
  }

  const sessionMap = sessionsLog.reduce((acc, dateKey) => {
    acc[dateKey] = (acc[dateKey] || 0) + 1;
    return acc;
  }, {});

  return dayKeys.map((dateKey) => ({
    dateKey,
    label: dateKey.slice(5),
    tasks: tasks.filter((task) => task.completedAt === dateKey).length,
    focus: sessionMap[dateKey] || 0
  }));
}

export function getTopPriorityTasks(tasks, limit = 3) {
  const priorityRank = { alta: 0, normal: 1, baja: 2 };

  return tasks
    .filter((task) => !task.done)
    .sort((a, b) => {
      const rankA = priorityRank[a.priority] ?? 1;
      const rankB = priorityRank[b.priority] ?? 1;
      if (rankA !== rankB) return rankA - rankB;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return a.createdAt - b.createdAt;
    })
    .slice(0, limit);
}

export function getTodayKey() {
  return getDateKey(new Date());
}

export function getDaysToDueDate(dueDateKey) {
  return getDaysToDue(dueDateKey);
}
