import { getDaysToDueDate, getTodayKey } from '../modules/analytics.js';

function createBadge(text, type = '') {
  const badge = document.createElement('span');
  badge.className = `badge ${type}`.trim();
  badge.textContent = text;
  return badge;
}

function getDueBadge(dueDate) {
  if (!dueDate) return null;

  const daysToDue = getDaysToDueDate(dueDate);
  if (daysToDue === null) return null;

  if (daysToDue < 0) return createBadge(`Vencida ${Math.abs(daysToDue)}d`, 'badge-danger');
  if (daysToDue === 0) return createBadge('Vence hoy', 'badge-warn');
  if (daysToDue <= 2) return createBadge(`Vence en ${daysToDue}d`, 'badge-warn');
  return createBadge(`Vence ${dueDate}`, 'badge-soft');
}

export function createTaskItem(task, projectName, handlers) {
  const item = document.createElement('li');
  item.className = `task-item ${task.done ? 'done' : ''}`;

  const top = document.createElement('div');
  top.className = 'task-main';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'task-title-wrap';

  const title = document.createElement('span');
  title.className = 'task-title';
  title.textContent = task.title;

  const meta = document.createElement('div');
  meta.className = 'task-meta';
  meta.append(createBadge(task.priority, task.priority === 'alta' ? 'badge-danger' : task.priority === 'baja' ? 'badge-soft' : 'badge-mid'));

  if (projectName) meta.append(createBadge(projectName, 'badge-soft'));

  const dueBadge = getDueBadge(task.dueDate);
  if (dueBadge) meta.append(dueBadge);

  if (task.focusSessions > 0) meta.append(createBadge(`${task.focusSessions} focus`, 'badge-mid'));

  titleWrap.append(title, meta);

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = task.done ? 'Reabrir' : 'Completar';
  button.addEventListener('click', () => handlers.onToggleTask(task.id));

  top.append(titleWrap, button);
  item.append(top);

  const subtasksBlock = document.createElement('div');
  subtasksBlock.className = 'subtasks-block';

  if (task.subtasks.length > 0) {
    const list = document.createElement('ul');
    list.className = 'subtask-list';

    task.subtasks.forEach((subtask) => {
      const row = document.createElement('li');
      row.className = 'subtask-row';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = subtask.done;
      checkbox.addEventListener('change', () => handlers.onToggleSubtask(task.id, subtask.id));

      const label = document.createElement('span');
      label.textContent = subtask.title;
      if (subtask.done) label.className = 'subtask-done';

      row.append(checkbox, label);
      list.appendChild(row);
    });

    subtasksBlock.appendChild(list);
  }

  const subtaskForm = document.createElement('form');
  subtaskForm.className = 'subtask-form';

  const subtaskInput = document.createElement('input');
  subtaskInput.type = 'text';
  subtaskInput.placeholder = 'Agregar subtarea';

  const addSubtaskButton = document.createElement('button');
  addSubtaskButton.type = 'submit';
  addSubtaskButton.textContent = 'Add';

  subtaskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = subtaskInput.value.trim();
    if (!value) return;
    handlers.onAddSubtask(task.id, value);
  });

  subtaskForm.append(subtaskInput, addSubtaskButton);
  subtasksBlock.appendChild(subtaskForm);

  item.appendChild(subtasksBlock);
  return item;
}

function computeHabitStreak(habit) {
  const today = getTodayKey();
  const historySet = new Set(habit.history);

  let streak = 0;
  let cursor = today;

  while (historySet.has(cursor)) {
    streak += 1;
    const [year, month, day] = cursor.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    date.setDate(date.getDate() - 1);
    cursor = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  return streak;
}

export function createHabitItem(habit, handlers) {
  const today = getTodayKey();
  const doneToday = habit.history.includes(today);

  const item = document.createElement('li');
  item.className = `habit-item ${doneToday ? 'done' : ''}`;

  const left = document.createElement('div');

  const title = document.createElement('strong');
  title.textContent = habit.title;

  const meta = document.createElement('div');
  meta.className = 'habit-meta';
  meta.textContent = `${habit.frequency} | racha ${computeHabitStreak(habit)}d`;

  left.append(title, meta);

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = doneToday ? 'Desmarcar hoy' : 'Marcar hoy';
  button.addEventListener('click', () => handlers.onToggleHabit(habit.id));

  item.append(left, button);
  return item;
}
