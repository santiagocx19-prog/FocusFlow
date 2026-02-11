import { createInitialState, setState } from './core/state.js';
import { saveState, loadState, normalizeState } from './core/storage.js';
import { EventBus } from './core/eventBus.js';
import { RuleEngine } from './core/ruleEngine.js';
import { addTask, toggleTask, addSubtask, toggleSubtask, addProject, addFocusSessionToTopTask } from './modules/taskManager.js';
import { addHabit, toggleHabitForToday } from './modules/habitManager.js';
import {
  calculateStats,
  calculateStreak,
  calculateAdvancedStreak,
  calculateWeeklyProductivity,
  getTopPriorityTasks,
  getTodayKey
} from './modules/analytics.js';
import { getDifficultyFromStats } from './modules/difficultyManager.js';
import {
  renderProjectOptions,
  renderTasks,
  renderStats,
  renderDifficulty,
  renderStreak,
  renderWeekly,
  renderSuggestions,
  renderHabits,
  renderPomodoro
} from './ui/renderer.js';

const THEME_STORAGE_KEY = 'focusforge_theme';
const VALID_THEMES = ['light', 'dark', 'midnight-gold'];
const THEME_ACCENTS = {
  light: '#0a5f5a',
  dark: '#3ea7a0',
  'midnight-gold': '#c89b55'
};

const form = document.getElementById('task-form');
const input = document.getElementById('task-input');
const prioritySelect = document.getElementById('priority-select');
const dueInput = document.getElementById('due-input');
const projectSelect = document.getElementById('project-select');
const subtaskSeed = document.getElementById('subtask-seed');
const projectForm = document.getElementById('project-form');
const projectInput = document.getElementById('project-input');

const habitForm = document.getElementById('habit-form');
const habitInput = document.getElementById('habit-input');
const habitFrequency = document.getElementById('habit-frequency');

const taskList = document.getElementById('task-list');
const statsNode = document.getElementById('stats');
const difficultyNode = document.getElementById('difficulty');
const streakNode = document.getElementById('streak');
const weeklyNode = document.getElementById('weekly');
const suggestionsNode = document.getElementById('suggestions');
const habitList = document.getElementById('habit-list');

const pomodoroDisplay = document.getElementById('pomodoro-display');
const pomodoroStart = document.getElementById('pomodoro-start');
const pomodoroSkip = document.getElementById('pomodoro-skip');
const pomodoroReset = document.getElementById('pomodoro-reset');
const workMinutesInput = document.getElementById('work-minutes');
const breakMinutesInput = document.getElementById('break-minutes');

const notificationsEnable = document.getElementById('notifications-enable');
const dueCheckNow = document.getElementById('due-check-now');
const exportBtn = document.getElementById('export-btn');
const importInput = document.getElementById('import-input');

const themeSelect = document.getElementById('theme-select');
const themeChip = document.getElementById('theme-chip');

const bus = new EventBus();
const rules = new RuleEngine();

let state = loadState() || createInitialState();
let pomodoroTickerId = null;

function updateThemeChip(theme) {
  const color = THEME_ACCENTS[theme] || THEME_ACCENTS.light;
  themeChip.style.setProperty('--chip-color', color);
  themeChip.title = `Acento: ${theme}`;
}

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  themeSelect.value = theme;
  updateThemeChip(theme);
}

function getInitialTheme() {
  const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (VALID_THEMES.includes(storedTheme)) {
    return storedTheme;
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function setTheme(theme) {
  if (!VALID_THEMES.includes(theme)) return;
  applyTheme(theme);
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}

function recomputeDerivedState() {
  const stats = calculateStats(state.tasks);
  const difficulty = getDifficultyFromStats(stats);
  const streak = calculateStreak(state.tasks);
  const advancedStreak = calculateAdvancedStreak(state.tasks, state.habits);
  const weekly = calculateWeeklyProductivity(state.tasks, state.pomodoro.sessionsLog);

  state = setState(state, { stats, difficulty, streak, advancedStreak, weekly });
}

function computeSuggestions(trigger) {
  const nextSuggestions = [];

  rules.run({
    event: trigger,
    state,
    addSuggestion: (message) => {
      if (!nextSuggestions.includes(message)) {
        nextSuggestions.push(message);
      }
    }
  });

  state = setState(state, { suggestions: nextSuggestions });
}

function persistAndRender() {
  saveState(state);

  renderProjectOptions(projectSelect, state.projects);
  renderTasks(taskList, state.tasks, state.projects, {
    onToggleTask: handleToggleTask,
    onAddSubtask: handleAddSubtask,
    onToggleSubtask: handleToggleSubtask
  });

  renderStats(statsNode, state.stats);
  renderDifficulty(difficultyNode, state.difficulty);
  renderStreak(streakNode, state.streak, state.advancedStreak);
  renderWeekly(weeklyNode, state.weekly);
  renderSuggestions(suggestionsNode, state.suggestions);
  renderHabits(habitList, state.habits, { onToggleHabit: handleToggleHabit });
  renderPomodoro(pomodoroDisplay, state.pomodoro);

  workMinutesInput.value = String(state.pomodoro.workMinutes);
  breakMinutesInput.value = String(state.pomodoro.breakMinutes);
}

function refresh(trigger) {
  recomputeDerivedState();
  computeSuggestions(trigger);
  persistAndRender();
}

function handleAddTask(payload) {
  state = addTask(state, payload);
  bus.emit('state:changed', { trigger: 'task:added' });
}

function handleToggleTask(taskId) {
  state = toggleTask(state, taskId);
  bus.emit('state:changed', { trigger: 'task:toggled' });
}

function handleAddSubtask(taskId, title) {
  state = addSubtask(state, taskId, title);
  bus.emit('state:changed', { trigger: 'subtask:added' });
}

function handleToggleSubtask(taskId, subtaskId) {
  state = toggleSubtask(state, taskId, subtaskId);
  bus.emit('state:changed', { trigger: 'subtask:toggled' });
}

function handleAddProject(name) {
  state = addProject(state, name);
  bus.emit('state:changed', { trigger: 'project:added' });
}

function handleAddHabit(title, frequency) {
  state = addHabit(state, title, frequency);
  bus.emit('state:changed', { trigger: 'habit:added' });
}

function handleToggleHabit(habitId) {
  state = toggleHabitForToday(state, habitId);
  bus.emit('state:changed', { trigger: 'habit:toggled' });
}

function ensurePomodoroTicker() {
  if (pomodoroTickerId !== null) return;

  pomodoroTickerId = window.setInterval(() => {
    if (!state.pomodoro.isRunning) return;

    if (state.pomodoro.secondsLeft > 0) {
      state = setState(state, {
        pomodoro: {
          ...state.pomodoro,
          secondsLeft: state.pomodoro.secondsLeft - 1
        }
      });
      renderPomodoro(pomodoroDisplay, state.pomodoro);
      return;
    }

    if (state.pomodoro.mode === 'work') {
      const today = getTodayKey();
      state = addFocusSessionToTopTask(state);
      state = setState(state, {
        pomodoro: {
          ...state.pomodoro,
          mode: 'break',
          secondsLeft: state.pomodoro.breakMinutes * 60,
          sessionsCompleted: state.pomodoro.sessionsCompleted + 1,
          sessionsLog: [...state.pomodoro.sessionsLog, today]
        }
      });
    } else {
      state = setState(state, {
        pomodoro: {
          ...state.pomodoro,
          mode: 'work',
          secondsLeft: state.pomodoro.workMinutes * 60
        }
      });
    }

    refresh('pomodoro:tick');
  }, 1000);
}

function togglePomodoroRunning() {
  state = setState(state, {
    pomodoro: {
      ...state.pomodoro,
      isRunning: !state.pomodoro.isRunning
    }
  });

  ensurePomodoroTicker();
  persistAndRender();
}

function switchPomodoroMode() {
  const nextMode = state.pomodoro.mode === 'work' ? 'break' : 'work';
  const nextSeconds = nextMode === 'work' ? state.pomodoro.workMinutes * 60 : state.pomodoro.breakMinutes * 60;

  state = setState(state, {
    pomodoro: {
      ...state.pomodoro,
      mode: nextMode,
      secondsLeft: nextSeconds,
      isRunning: false
    }
  });

  persistAndRender();
}

function resetPomodoro() {
  state = setState(state, {
    pomodoro: {
      ...state.pomodoro,
      mode: 'work',
      isRunning: false,
      secondsLeft: state.pomodoro.workMinutes * 60
    }
  });

  persistAndRender();
}

function updatePomodoroDurations() {
  const workMinutes = Math.max(5, Number(workMinutesInput.value || 25));
  const breakMinutes = Math.max(1, Number(breakMinutesInput.value || 5));

  state = setState(state, {
    pomodoro: {
      ...state.pomodoro,
      workMinutes,
      breakMinutes,
      secondsLeft: state.pomodoro.mode === 'work' ? workMinutes * 60 : breakMinutes * 60,
      isRunning: false
    }
  });

  persistAndRender();
}

async function enableNotifications() {
  if (!('Notification' in window)) {
    window.alert('Tu navegador no soporta notificaciones.');
    return;
  }

  if (Notification.permission === 'granted') {
    window.alert('Notificaciones ya activadas.');
    return;
  }

  const result = await Notification.requestPermission();
  if (result === 'granted') {
    window.alert('Notificaciones activadas.');
  }
}

function checkDueAlerts() {
  const dueOrOverdue = state.tasks.filter((task) => !task.done && task.dueDate).filter((task) => {
    const due = new Date(task.dueDate + 'T00:00:00');
    const now = new Date();
    due.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);

    const days = Math.floor((due.getTime() - now.getTime()) / 86400000);
    return days <= 1;
  });

  if (!dueOrOverdue.length) {
    window.alert('No hay tareas por vencer en las proximas 24h.');
    return;
  }

  const message = `Tienes ${dueOrOverdue.length} tarea(s) por vencer pronto.`;

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('FocusForge - Vencimientos', { body: message });
  } else {
    window.alert(message);
  }
}

function exportState() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

  anchor.href = url;
  anchor.download = `focusforge-backup-${stamp}.json`;
  anchor.click();

  URL.revokeObjectURL(url);
}

function importStateFromFile(file) {
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      state = normalizeState(parsed);
      bus.emit('state:changed', { trigger: 'import:data' });
    } catch {
      window.alert('El archivo no es un JSON valido de FocusForge.');
    }
  };

  reader.readAsText(file);
}

rules.registerRule(
  'suggest-top-3-on-backlog',
  ({ state: currentState }) => currentState.stats.open > 8,
  ({ state: currentState, addSuggestion }) => {
    const top = getTopPriorityTasks(currentState.tasks, 3);
    if (top.length > 0) {
      addSuggestion(`Backlog alto: enfocate en 3 tareas -> ${top.map((task) => task.title).join(' | ')}`);
    }
  }
);

rules.registerRule(
  'suggest-recovery-plan',
  ({ state: currentState }) => currentState.advancedStreak.atRisk,
  ({ addSuggestion }) => {
    addSuggestion('Tu racha esta en riesgo. Plan de recuperacion: completa 1 tarea de alta prioridad hoy.');
  }
);

rules.registerRule(
  'suggest-momentum',
  ({ state: currentState }) => currentState.stats.completedToday >= 3,
  ({ addSuggestion }) => {
    addSuggestion('Buen momentum: completa una tarea extra para cerrar fuerte el dia.');
  }
);

rules.registerRule(
  'suggest-overdue-cleanup',
  ({ state: currentState }) => currentState.stats.overdue > 0,
  ({ state: currentState, addSuggestion }) => {
    addSuggestion(`Tienes ${currentState.stats.overdue} tarea(s) vencida(s). Haz una limpieza de vencimientos primero.`);
  }
);

bus.on('state:changed', ({ trigger }) => {
  refresh(trigger || 'state:changed');
});

form.addEventListener('submit', (event) => {
  event.preventDefault();

  handleAddTask({
    title: input.value,
    priority: prioritySelect.value,
    dueDate: dueInput.value,
    projectId: projectSelect.value,
    subtaskSeed: subtaskSeed.value
  });

  form.reset();
  prioritySelect.value = 'normal';
  renderProjectOptions(projectSelect, state.projects);
  input.focus();
});

projectForm.addEventListener('submit', (event) => {
  event.preventDefault();
  handleAddProject(projectInput.value);
  projectForm.reset();
});

habitForm.addEventListener('submit', (event) => {
  event.preventDefault();
  handleAddHabit(habitInput.value, habitFrequency.value);
  habitForm.reset();
});

pomodoroStart.addEventListener('click', togglePomodoroRunning);
pomodoroSkip.addEventListener('click', switchPomodoroMode);
pomodoroReset.addEventListener('click', resetPomodoro);
workMinutesInput.addEventListener('change', updatePomodoroDurations);
breakMinutesInput.addEventListener('change', updatePomodoroDurations);

notificationsEnable.addEventListener('click', enableNotifications);
dueCheckNow.addEventListener('click', checkDueAlerts);
exportBtn.addEventListener('click', exportState);
importInput.addEventListener('change', () => {
  importStateFromFile(importInput.files[0]);
  importInput.value = '';
});

themeSelect.addEventListener('change', () => {
  setTheme(themeSelect.value);
});

themeSelect.addEventListener('input', () => {
  updateThemeChip(themeSelect.value);
});

setTheme(getInitialTheme());
refresh('boot');
ensurePomodoroTicker();
