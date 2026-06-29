const taskInput = document.getElementById('taskInput');
const subjectSelect = document.getElementById('subjectSelect');
const dueDateInput = document.getElementById('dueDateInput');
const prioritySelect = document.getElementById('prioritySelect');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const progressText = document.getElementById('progressText');
const progressPercent = document.getElementById('progressPercent');
const progressFill = document.getElementById('progressFill');
const statTotal = document.getElementById('statTotal');
const statDone = document.getElementById('statDone');
const statPending = document.getElementById('statPending');
const statOverdue = document.getElementById('statOverdue');
const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
const subjectFiltersContainer = document.getElementById('subjectFilters');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');
const darkToggle = document.getElementById('darkToggle');
const editExamDateBtn = document.getElementById('editExamDateBtn');
const examDateInput = document.getElementById('examDateInput');
const countdownBox = document.getElementById('countdownBox');
const daysLeftLabel = document.getElementById('daysLeft');

const LOCAL_STORAGE_TASKS_KEY = 'studyPlannerTasks';
const LOCAL_STORAGE_THEME_KEY = 'studyPlannerTheme';
const LOCAL_STORAGE_EXAM_DATE_KEY = 'studyPlannerExamDate';


const SUBJECTS = [
  'All',
  'General',
  'Math',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'History',
  'Geography',
  'CS'
];

let tasks = [];
let activeFilter = 'All';
let activeSubjectFilter = 'All';

function loadState() {
  try {
    const savedTasks = localStorage.getItem(LOCAL_STORAGE_TASKS_KEY);
    tasks = savedTasks ? JSON.parse(savedTasks) : [];
  } catch (error) {
    tasks = [];
  }

  const savedTheme = localStorage.getItem(LOCAL_STORAGE_THEME_KEY);
  if (savedTheme === 'dark') {
    document.body.classList.add('dark');
    darkToggle.textContent = '☀️';
  }

  const savedExamDate = localStorage.getItem(LOCAL_STORAGE_EXAM_DATE_KEY);
  if (savedExamDate) {
    examDateInput.value = savedExamDate;
  }
}

function saveState() {
  localStorage.setItem(LOCAL_STORAGE_TASKS_KEY, JSON.stringify(tasks));
}

function saveExamDate(dateValue) {
  if (!dateValue) {
    localStorage.removeItem(LOCAL_STORAGE_EXAM_DATE_KEY);
    examDateInput.value = '';
    return;
  }

  localStorage.setItem(LOCAL_STORAGE_EXAM_DATE_KEY, dateValue);
}

function createSubjectFilters() {
  subjectFiltersContainer.innerHTML = '';

  SUBJECTS.forEach(subject => {
    const button = document.createElement('button');
    button.className = 'subject-filter-btn';
    button.type = 'button';
    button.textContent = subject === 'All' ? 'All subjects' : subject;
    button.dataset.subject = subject;
    if (subject === activeSubjectFilter) {
      button.classList.add('active');
    }

    button.addEventListener('click', () => {
      activeSubjectFilter = subject;
      updateActiveFilterUI();
      renderTasks();
      createSubjectFilters();
    });

    subjectFiltersContainer.appendChild(button);
  });
}

function updateActiveFilterUI() {
  filterButtons.forEach(button => {
    button.classList.toggle('active', button.dataset.filter === activeFilter);
  });

  Array.from(subjectFiltersContainer.children).forEach(button => {
    button.classList.toggle('active', button.dataset.subject === activeSubjectFilter);
  });
}

function getDaysUntilExam(dateValue) {
  if (!dateValue) {
    return null;
  }

  const today = new Date();
  const examDate = new Date(dateValue + 'T00:00:00');
  const diffTime = examDate.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
}

function formatDueDate(value) {
  if (!value) return 'No due date';
  const date = new Date(value + 'T00:00:00');
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  });
}

function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;
  const due = new Date(task.dueDate + 'T23:59:59');
  return due < new Date();
}

function renderTasks() {
  const visibleTasks = tasks
    .filter(task => {
      if (activeFilter === 'active' && task.completed) return false;
      if (activeFilter === 'completed' && !task.completed) return false;
      if (activeSubjectFilter !== 'All' && task.subject !== activeSubjectFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      return new Date(a.createdAt) - new Date(b.createdAt);
    });

  taskList.innerHTML = '';

  if (visibleTasks.length === 0) {
    emptyState.style.display = 'block';
    taskList.style.display = 'none';
  } else {
    emptyState.style.display = 'none';
    taskList.style.display = 'block';

    visibleTasks.forEach(task => {
      const listItem = document.createElement('li');
      listItem.className = 'task-item';
      if (task.completed) {
        listItem.classList.add('completed');
      }
      if (isOverdue(task)) {
        listItem.classList.add('overdue');
      }

      listItem.innerHTML = `
        <div class="task-main">
          <button class="task-checkbox" aria-label="Toggle complete" data-id="${task.id}">
            ${task.completed ? '✅' : '⬜'}
          </button>
          <div class="task-info">
            <p class="task-title">${task.title}</p>
            <div class="task-meta">
              <span class="badge-subject">${task.subject}</span>
              <span class="badge-priority ${task.priority}">${task.priority}</span>
              <span class="badge-due ${isOverdue(task) ? 'overdue' : ''}">${formatDueDate(task.dueDate)}</span>
              ${isOverdue(task) ? '<span class="task-overdue">Overdue</span>' : ''}
            </div>
          </div>
        </div>
        <button class="task-delete" aria-label="Delete task" data-id="${task.id}">✕</button>
      `;

      taskList.appendChild(listItem);
    });
  }

  attachTaskEventHandlers();
  updateStats();
}

function attachTaskEventHandlers() {
  const checkboxButtons = taskList.querySelectorAll('.task-checkbox');
  checkboxButtons.forEach(button => {
    button.addEventListener('click', () => {
      const taskId = button.dataset.id;
      toggleTaskCompletion(taskId);
    });
  });

  const deleteButtons = taskList.querySelectorAll('.task-delete');
  deleteButtons.forEach(button => {
    button.addEventListener('click', () => {
      const taskId = button.dataset.id;
      deleteTask(taskId);
    });
  });
}

function addTask() {
  const title = taskInput.value.trim();
  const subject = subjectSelect.value;
  const dueDate = dueDateInput.value;
  const priority = prioritySelect.value;

  if (!title) {
    taskInput.focus();
    return;
  }

  const newTask = {
    id: Date.now().toString(),
    title,
    subject,
    dueDate,
    priority,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.push(newTask);
  saveState();
  renderTasks();
  taskInput.value = '';
  dueDateInput.value = '';
  subjectSelect.value = 'General';
  prioritySelect.value = 'medium';
}

function toggleTaskCompletion(taskId) {
  tasks = tasks.map(task => {
    if (task.id === taskId) {
      return { ...task, completed: !task.completed };
    }
    return task;
  });

  saveState();
  renderTasks();
}

function deleteTask(taskId) {
  tasks = tasks.filter(task => task.id !== taskId);
  saveState();
  renderTasks();
}

function clearCompletedTasks() {
  tasks = tasks.filter(task => !task.completed);
  saveState();
  renderTasks();
}

function updateStats() {
  const total = tasks.length;
  const done = tasks.filter(task => task.completed).length;
  const pending = tasks.filter(task => !task.completed).length;
  const overdue = tasks.filter(isOverdue).length;

  statTotal.textContent = total;
  statDone.textContent = done;
  statPending.textContent = pending;
  statOverdue.textContent = overdue;

  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  progressText.textContent = `${done} of ${total} tasks done today`;
  progressPercent.textContent = `${percent}%`;
  progressFill.style.width = `${percent}%`;
}

function updateCountdown() {
  const examDate = examDateInput.value;
  const days = getDaysUntilExam(examDate);

  if (days === null) {
    daysLeftLabel.textContent = '--';
    return;
  }

  daysLeftLabel.textContent = days;
}

function toggleDarkMode() {
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem(LOCAL_STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
  darkToggle.textContent = isDark ? '☀️' : '🌙';
}

function setupEventListeners() {
  addBtn.addEventListener('click', addTask);

  taskInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      addTask();
    }
  });

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      activeFilter = button.dataset.filter;
      updateActiveFilterUI();
      renderTasks();
    });
  });

  clearCompletedBtn.addEventListener('click', clearCompletedTasks);
  darkToggle.addEventListener('click', toggleDarkMode);

  editExamDateBtn.addEventListener('click', () => {
    examDateInput.classList.toggle('visible');
    if (examDateInput.classList.contains('visible')) {
      examDateInput.focus();
    }
  });

  examDateInput.addEventListener('change', () => {
    saveExamDate(examDateInput.value);
    updateCountdown();
  });
}

function initialize() {
  loadState();
  createSubjectFilters();
  updateActiveFilterUI();
  setupEventListeners();
  renderTasks();
  updateCountdown();
}

initialize();
