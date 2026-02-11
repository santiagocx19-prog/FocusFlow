import { createTaskItem, createHabitItem } from './components.js';

export function renderProjectOptions(selectNode, projects) {
  selectNode.innerHTML = '';
  projects.forEach((project) => {
    const option = document.createElement('option');
    option.value = project.id;
    option.textContent = project.name;
    selectNode.appendChild(option);
  });
}

export function renderTasks(container, tasks, projects, handlers) {
  container.innerHTML = '';

  if (tasks.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'small';
    empty.textContent = 'No hay tareas aun.';
    container.appendChild(empty);
    return;
  }

  const projectMap = Object.fromEntries(projects.map((project) => [project.id, project.name]));
  tasks.forEach((task) => container.appendChild(createTaskItem(task, projectMap[task.projectId], handlers)));
}

export function renderStats(container, stats) {
  container.textContent = `Total: ${stats.total} | Abiertas: ${stats.open} | Completadas: ${stats.completed} | Progreso: ${stats.completionRate}% | Vencidas: ${stats.overdue} | Hoy: ${stats.completedToday}`;
}

export function renderDifficulty(container, difficulty) {
  container.textContent = `Dificultad actual: ${difficulty}`;
}

export function renderStreak(container, streak, advancedStreak) {
  const risk = advancedStreak.atRisk ? ' | en riesgo hoy' : '';
  container.textContent = `Racha tareas: ${streak.current}d (mejor ${streak.best}) | Racha total: ${advancedStreak.current}d (hasta ayer ${advancedStreak.upToYesterday})${risk}`;
}

export function renderWeekly(container, weekly) {
  container.innerHTML = '';

  const maxValue = Math.max(1, ...weekly.map((day) => day.tasks + day.focus));
  weekly.forEach((day) => {
    const row = document.createElement('div');
    row.className = 'weekly-row';

    const label = document.createElement('span');
    label.className = 'weekly-label';
    label.textContent = day.label;

    const bar = document.createElement('div');
    bar.className = 'weekly-bar';

    const fill = document.createElement('div');
    fill.className = 'weekly-fill';
    fill.style.width = `${Math.round(((day.tasks + day.focus) / maxValue) * 100)}%`;

    const value = document.createElement('span');
    value.className = 'weekly-value';
    value.textContent = `T:${day.tasks} F:${day.focus}`;

    bar.append(fill);
    row.append(label, bar, value);
    container.appendChild(row);
  });
}

export function renderSuggestions(container, suggestions) {
  container.innerHTML = '';

  if (!suggestions.length) {
    const empty = document.createElement('li');
    empty.className = 'small';
    empty.textContent = 'Sin sugerencias por ahora.';
    container.appendChild(empty);
    return;
  }

  suggestions.forEach((suggestion) => {
    const li = document.createElement('li');
    li.textContent = suggestion;
    container.appendChild(li);
  });
}

export function renderHabits(container, habits, handlers) {
  container.innerHTML = '';

  if (habits.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'small';
    empty.textContent = 'No hay habitos aun.';
    container.appendChild(empty);
    return;
  }

  habits.forEach((habit) => container.appendChild(createHabitItem(habit, handlers)));
}

export function renderPomodoro(container, pomodoro) {
  const minutes = String(Math.floor(pomodoro.secondsLeft / 60)).padStart(2, '0');
  const seconds = String(pomodoro.secondsLeft % 60).padStart(2, '0');
  const modeLabel = pomodoro.mode === 'work' ? 'Focus' : 'Break';

  container.textContent = `${modeLabel} ${minutes}:${seconds} | Sesiones completadas: ${pomodoro.sessionsCompleted}`;
}
