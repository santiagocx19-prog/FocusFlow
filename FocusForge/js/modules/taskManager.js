function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizePriority(priority) {
  return ['baja', 'normal', 'alta'].includes(priority) ? priority : 'normal';
}

function createSubtasks(seed = '') {
  return seed
    .split(',')
    .map((title) => title.trim())
    .filter(Boolean)
    .map((title) => ({
      id: crypto.randomUUID(),
      title,
      done: false
    }));
}

function createTask({ title, priority, dueDate, projectId, subtaskSeed }) {
  return {
    id: crypto.randomUUID(),
    title,
    done: false,
    priority: normalizePriority(priority),
    dueDate: dueDate || '',
    projectId: projectId || 'inbox',
    createdAt: Date.now(),
    completedAt: null,
    focusSessions: 0,
    subtasks: createSubtasks(subtaskSeed)
  };
}

export function addProject(state, name) {
  const cleanName = String(name || '').trim();
  if (!cleanName) return state;

  const exists = state.projects.some((project) => project.name.toLowerCase() === cleanName.toLowerCase());
  if (exists) return state;

  return {
    ...state,
    projects: [...state.projects, { id: crypto.randomUUID(), name: cleanName }]
  };
}

export function addTask(state, payload) {
  const title = String(payload?.title || '').trim();
  if (!title) return state;

  const task = createTask({
    title,
    priority: payload?.priority,
    dueDate: payload?.dueDate,
    projectId: payload?.projectId,
    subtaskSeed: payload?.subtaskSeed
  });

  return {
    ...state,
    tasks: [...state.tasks, task]
  };
}

export function addSubtask(state, taskId, title) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return state;

  return {
    ...state,
    tasks: state.tasks.map((task) => {
      if (task.id !== taskId) return task;

      return {
        ...task,
        subtasks: [...task.subtasks, { id: crypto.randomUUID(), title: cleanTitle, done: false }]
      };
    })
  };
}

export function toggleSubtask(state, taskId, subtaskId) {
  return {
    ...state,
    tasks: state.tasks.map((task) => {
      if (task.id !== taskId) return task;

      const subtasks = task.subtasks.map((subtask) =>
        subtask.id === subtaskId ? { ...subtask, done: !subtask.done } : subtask
      );

      const allSubtasksDone = subtasks.length > 0 && subtasks.every((subtask) => subtask.done);
      const done = allSubtasksDone ? true : task.done;

      return {
        ...task,
        subtasks,
        done,
        completedAt: done ? (task.completedAt || getTodayKey()) : null
      };
    })
  };
}

export function toggleTask(state, taskId) {
  return {
    ...state,
    tasks: state.tasks.map((task) => {
      if (task.id !== taskId) return task;

      const done = !task.done;
      return {
        ...task,
        done,
        completedAt: done ? getTodayKey() : null,
        subtasks: done ? task.subtasks.map((subtask) => ({ ...subtask, done: true })) : task.subtasks
      };
    })
  };
}

export function addFocusSessionToTopTask(state) {
  const candidate = state.tasks
    .filter((task) => !task.done)
    .sort((a, b) => {
      const priorityRank = { alta: 0, normal: 1, baja: 2 };
      if (priorityRank[a.priority] !== priorityRank[b.priority]) {
        return priorityRank[a.priority] - priorityRank[b.priority];
      }

      if (a.dueDate && b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }

      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return a.createdAt - b.createdAt;
    })[0];

  if (!candidate) return state;

  return {
    ...state,
    tasks: state.tasks.map((task) =>
      task.id === candidate.id ? { ...task, focusSessions: task.focusSessions + 1 } : task
    )
  };
}
