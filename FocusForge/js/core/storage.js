import { createInitialState } from './state.js';

const STORAGE_KEY = 'focusforge_state';

function normalizeTask(task) {
  if (!task || typeof task !== 'object') return null;

  return {
    id: String(task.id || crypto.randomUUID()),
    title: String(task.title || '').trim(),
    done: Boolean(task.done),
    priority: ['baja', 'normal', 'alta'].includes(task.priority) ? task.priority : 'normal',
    dueDate: typeof task.dueDate === 'string' ? task.dueDate : '',
    projectId: typeof task.projectId === 'string' ? task.projectId : 'inbox',
    createdAt: Number(task.createdAt || Date.now()),
    completedAt: typeof task.completedAt === 'string' ? task.completedAt : null,
    focusSessions: Number(task.focusSessions || 0),
    subtasks: Array.isArray(task.subtasks)
      ? task.subtasks.map((subtask) => ({
          id: String(subtask?.id || crypto.randomUUID()),
          title: String(subtask?.title || '').trim(),
          done: Boolean(subtask?.done)
        })).filter((subtask) => subtask.title)
      : []
  };
}

function normalizeHabit(habit) {
  if (!habit || typeof habit !== 'object') return null;

  return {
    id: String(habit.id || crypto.randomUUID()),
    title: String(habit.title || '').trim(),
    frequency: habit.frequency === 'weekly' ? 'weekly' : 'daily',
    history: Array.isArray(habit.history) ? habit.history.filter((item) => typeof item === 'string') : []
  };
}

function normalizeProject(project) {
  if (!project || typeof project !== 'object') return null;

  return {
    id: String(project.id || crypto.randomUUID()),
    name: String(project.name || '').trim()
  };
}

function normalizePomodoro(rawPomodoro, basePomodoro) {
  const merged = { ...basePomodoro, ...(rawPomodoro || {}) };

  return {
    mode: merged.mode === 'break' ? 'break' : 'work',
    isRunning: Boolean(merged.isRunning),
    workMinutes: Math.max(5, Number(merged.workMinutes || 25)),
    breakMinutes: Math.max(1, Number(merged.breakMinutes || 5)),
    secondsLeft: Math.max(0, Number(merged.secondsLeft || basePomodoro.secondsLeft)),
    sessionsCompleted: Math.max(0, Number(merged.sessionsCompleted || 0)),
    sessionsLog: Array.isArray(merged.sessionsLog)
      ? merged.sessionsLog.filter((item) => typeof item === 'string')
      : []
  };
}

export function normalizeState(rawState) {
  const base = createInitialState();

  if (!rawState || typeof rawState !== 'object') {
    return base;
  }

  const projects = Array.isArray(rawState.projects)
    ? rawState.projects.map(normalizeProject).filter((project) => project && project.name)
    : [];

  const normalizedProjects = projects.length > 0 ? projects : base.projects;

  const tasks = Array.isArray(rawState.tasks)
    ? rawState.tasks.map(normalizeTask).filter((task) => task && task.title)
    : [];

  const habits = Array.isArray(rawState.habits)
    ? rawState.habits.map(normalizeHabit).filter((habit) => habit && habit.title)
    : [];

  const next = {
    ...base,
    ...rawState,
    projects: normalizedProjects,
    tasks,
    habits,
    suggestions: Array.isArray(rawState.suggestions) ? rawState.suggestions.filter((item) => typeof item === 'string') : [],
    pomodoro: normalizePomodoro(rawState.pomodoro, base.pomodoro)
  };

  return next;
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    return normalizeState(JSON.parse(raw));
  } catch {
    return null;
  }
}
