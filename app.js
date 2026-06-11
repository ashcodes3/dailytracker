// App State Management
const STATE = {
  currentDate: new Date(),       // Tracked day in Daily tab
  gridMonthDate: new Date(),     // Month in Monthly Grid tab
  tasks: [],                     // Habit configuration
  progress: {},                  // Completion data by date YYYY-MM-DD
  activeTab: 'daily',
  chartInstance: null
};

// Default Tasks
const DEFAULT_TASKS = [
  "sleep before 12:30 am",
  "wake up before 7:00 am",
  "gym tracker",
  "diet tracker",
  "meditation",
  "devotion",
  "study for 2 hrs",
  "insta time less than 2 hrs",
  "finances tracker",
  "skin and haircare",
  "content creation"
];

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupEventListeners();
  switchTab(STATE.activeTab);
  lucide.createIcons();
});

// Load data from LocalStorage
function loadData() {
  const tasksData = localStorage.getItem('auratracker_tasks');
  const progressData = localStorage.getItem('auratracker_progress');

  if (tasksData) {
    STATE.tasks = JSON.parse(tasksData);
  } else {
    // Populate defaults
    STATE.tasks = DEFAULT_TASKS.map((name, index) => ({
      id: `task_${Date.now()}_${index}`,
      name: name,
      active: true,
      createdAt: Date.now()
    }));
    saveTasks();
  }

  if (progressData) {
    STATE.progress = JSON.parse(progressData);
  } else {
    STATE.progress = {};
    saveProgress();
  }
}

// Persist Tasks to Storage
function saveTasks() {
  localStorage.setItem('auratracker_tasks', JSON.stringify(STATE.tasks));
}

// Persist Progress to Storage
function saveProgress() {
  localStorage.setItem('auratracker_progress', JSON.stringify(STATE.progress));
}

// Get Date String YYYY-MM-DD
function getDateStr(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Tab Swtiching Logic
function setupEventListeners() {
  // Navigation tabs
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      switchTab(tabId);
    });
  });

  // Daily View Date Navigators
  document.getElementById('prev-day').addEventListener('click', () => {
    STATE.currentDate.setDate(STATE.currentDate.getDate() - 1);
    updateDailyView();
  });

  document.getElementById('next-day').addEventListener('click', () => {
    STATE.currentDate.setDate(STATE.currentDate.getDate() + 1);
    updateDailyView();
  });

  document.getElementById('jump-today').addEventListener('click', () => {
    STATE.currentDate = new Date();
    updateDailyView();
  });

  // Click on date display opens hidden picker
  const dateDisplay = document.querySelector('.current-date-display');
  const hiddenPicker = document.getElementById('hidden-date-picker');
  hiddenPicker.addEventListener('change', (e) => {
    if (e.target.value) {
      STATE.currentDate = new Date(e.target.value);
      updateDailyView();
    }
  });

  // Monthly Grid Month Navigators
  document.getElementById('prev-month-grid').addEventListener('click', () => {
    STATE.gridMonthDate.setMonth(STATE.gridMonthDate.getMonth() - 1);
    updateMonthlyView();
  });

  document.getElementById('next-month-grid').addEventListener('click', () => {
    STATE.gridMonthDate.setMonth(STATE.gridMonthDate.getMonth() + 1);
    updateMonthlyView();
  });

  // Analytics filter change listeners
  document.getElementById('analytics-month-select').addEventListener('change', updateAnalyticsChart);
  document.getElementById('analytics-habit-select').addEventListener('change', updateAnalyticsChart);

  // Settings: Add Habit Form
  const addForm = document.getElementById('add-habit-form');
  addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('habit-name-input');
    const name = input.value.trim();
    if (name) {
      const newTask = {
        id: `task_${Date.now()}`,
        name: name,
        active: true,
        createdAt: Date.now()
      };
      STATE.tasks.push(newTask);
      saveTasks();
      input.value = '';
      
      // Update displays
      updateDailyView();
      updateManageHabitsList();
      populateAnalyticsFilters();
      // Re-trigger icon creation for new elements
      lucide.createIcons();
    }
  });
}

function switchTab(tabId) {
  STATE.activeTab = tabId;

  // Update navbar styling
  document.querySelectorAll('.nav-item').forEach(btn => {
    if (btn.getAttribute('data-tab') === tabId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Toggle sections visibility
  document.querySelectorAll('.tab-content').forEach(section => {
    section.classList.remove('active');
  });
  
  const activeSection = document.getElementById(`tab-${tabId}`);
  if (activeSection) {
    activeSection.classList.add('active');
  }

  // Update header content depending on selected tab
  const title = document.getElementById('page-title');
  const subtitle = document.getElementById('page-subtitle');

  if (tabId === 'daily') {
    title.textContent = "Daily Checklist";
    subtitle.textContent = "Track and complete your tasks";
    updateDailyView();
  } else if (tabId === 'monthly') {
    title.textContent = "Monthly Overview";
    subtitle.textContent = "Habit completion heatmap & matrix";
    updateMonthlyView();
  } else if (tabId === 'analytics') {
    title.textContent = "Consistency Analytics";
    subtitle.textContent = "Visualize completion rates and trends";
    populateAnalyticsFilters();
    updateAnalyticsChart();
  } else if (tabId === 'settings') {
    title.textContent = "Tracker Config";
    subtitle.textContent = "Manage tasks and habits";
    updateManageHabitsList();
  }
  
  lucide.createIcons();
}

// Daily View Updates
function updateDailyView() {
  const dateStr = getDateStr(STATE.currentDate);
  
  // Format long date string
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('current-date-text').textContent = STATE.currentDate.toLocaleDateString('en-US', options);
  document.getElementById('hidden-date-picker').value = dateStr;

  // Active Tasks
  const activeTasks = STATE.tasks.filter(t => t.active);
  document.getElementById('tasks-count').textContent = `${activeTasks.length} Tasks`;

  const container = document.getElementById('habits-list-container');
  container.innerHTML = '';

  if (activeTasks.length === 0) {
    container.innerHTML = `<p class="text-muted" style="text-align: center; padding: 2rem;">No active habits configured. Go to 'Manage Tasks' to add habits.</p>`;
    updateProgressRing(0, 0);
    return;
  }

  // Day completions state
  if (!STATE.progress[dateStr]) {
    STATE.progress[dateStr] = {};
  }
  const dayProgress = STATE.progress[dateStr];

  let completedCount = 0;

  activeTasks.forEach(task => {
    const isCompleted = !!dayProgress[task.id];
    if (isCompleted) completedCount++;

    const row = document.createElement('div');
    row.className = `habit-row ${isCompleted ? 'completed' : ''}`;
    row.innerHTML = `
      <div class="habit-row-info">
        <div class="checkbox-custom">
          <i data-lucide="check"></i>
        </div>
        <span class="habit-title">${escapeHTML(task.name)}</span>
      </div>
    `;

    row.addEventListener('click', () => {
      dayProgress[task.id] = !dayProgress[task.id];
      saveProgress();
      updateDailyView();
    });

    container.appendChild(row);
  });

  lucide.createIcons();
  updateProgressRing(completedCount, activeTasks.length);
}

// Recalculates and updates circular progress indicator
function updateProgressRing(completed, total) {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  
  // SVG Ring calculation
  const circle = document.getElementById('progress-circle-bar');
  const radius = circle.r.baseVal.value;
  const circumference = radius * 2 * Math.PI;
  
  circle.style.strokeDasharray = `${circumference} ${circumference}`;
  const offset = circumference - (percentage / 100) * circumference;
  circle.style.strokeDashoffset = offset;

  // Update text elements
  document.getElementById('daily-progress-percent').textContent = `${percentage}%`;
  document.getElementById('header-completion').textContent = `${percentage}%`;
  document.getElementById('stats-completed-count').textContent = completed;
  document.getElementById('stats-remaining-count').textContent = total - completed;
}

// Escape helper to avoid XSS issues
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Monthly Heatmap Matrix View Updates
function updateMonthlyView() {
  const year = STATE.gridMonthDate.getFullYear();
  const month = STATE.gridMonthDate.getMonth(); // 0-indexed

  // Update label
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  document.getElementById('grid-month-year-label').textContent = `${monthNames[month]} ${year}`;

  const gridContainer = document.getElementById('days-grid-container');
  gridContainer.innerHTML = '';

  // Get total days in month and day of week for start of month
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  // Empty cells leading up to 1st day of month
  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'grid-day empty-day';
    gridContainer.appendChild(emptyCell);
  }

  // Active Tasks Count
  const activeTasksCount = STATE.tasks.filter(t => t.active).length;

  // Populate days
  for (let day = 1; day <= totalDays; day++) {
    const currentDayDate = new Date(year, month, day);
    const dateStr = getDateStr(currentDayDate);
    const progressRecord = STATE.progress[dateStr] || {};
    
    // Count active completions on that day
    let completedCount = 0;
    STATE.tasks.forEach(task => {
      if (task.active && progressRecord[task.id]) {
        completedCount++;
      }
    });

    const completionRate = activeTasksCount > 0 ? (completedCount / activeTasksCount) : 0;
    
    // Select color level based on completion range
    let level = 0;
    if (completionRate > 0 && completionRate <= 0.25) level = 1;
    else if (completionRate > 0.25 && completionRate <= 0.5) level = 2;
    else if (completionRate > 0.5 && completionRate <= 0.75) level = 3;
    else if (completionRate > 0.75) level = 4;

    const dayCell = document.createElement('div');
    const isToday = getDateStr(new Date()) === dateStr;
    dayCell.className = `grid-day level-${level} ${isToday ? 'active-day' : ''}`;
    
    dayCell.innerHTML = `
      <span class="grid-day-number">${day}</span>
      <span class="grid-day-progress" style="color: ${level === 0 ? 'var(--color-text-muted)' : '#fff'}">
        ${Math.round(completionRate * 100)}%
      </span>
    `;

    // Jump to daily checklist on click
    dayCell.addEventListener('click', () => {
      STATE.currentDate = new Date(year, month, day);
      switchTab('daily');
    });

    gridContainer.appendChild(dayCell);
  }
}

// Populate Dropdowns for Analytics tab
function populateAnalyticsFilters() {
  const monthSelect = document.getElementById('analytics-month-select');
  const habitSelect = document.getElementById('analytics-habit-select');

  // Preserve selections if possible
  const prevMonthSel = monthSelect.value;
  const prevHabitSel = habitSelect.value;

  monthSelect.innerHTML = '';
  habitSelect.innerHTML = '';

  // 1. Months: Generate list of last 6 months
  const now = new Date();
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
    
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    monthSelect.appendChild(option);
  }

  // Restore month selection if it exists
  if (prevMonthSel && Array.from(monthSelect.options).some(o => o.value === prevMonthSel)) {
    monthSelect.value = prevMonthSel;
  }

  // 2. Habits
  STATE.tasks.forEach(task => {
    const option = document.createElement('option');
    option.value = task.id;
    option.textContent = task.name;
    habitSelect.appendChild(option);
  });

  // Restore habit selection
  if (prevHabitSel && Array.from(habitSelect.options).some(o => o.value === prevHabitSel)) {
    habitSelect.value = prevHabitSel;
  }
}

// Analytics Line Graph Render
function updateAnalyticsChart() {
  const monthVal = document.getElementById('analytics-month-select').value; // YYYY-MM
  const habitId = document.getElementById('analytics-habit-select').value;

  if (!monthVal || !habitId) return;

  const [yearStr, monthStr] = monthVal.split('-');
  const year = parseInt(yearStr);
  const month = parseInt(monthStr) - 1; // 0-indexed month

  const totalDays = new Date(year, month + 1, 0).getDate();
  
  const labels = [];
  const chartData = [];
  let completedDaysCount = 0;

  // Extract completed/incomplete data for all days in that month
  for (let day = 1; day <= totalDays; day++) {
    const currentDayDate = new Date(year, month, day);
    const dateStr = getDateStr(currentDayDate);
    const progressRecord = STATE.progress[dateStr] || {};
    
    const completed = !!progressRecord[habitId];
    chartData.push(completed ? 1 : 0);
    labels.push(day);

    if (completed) {
      completedDaysCount++;
    }
  }

  // Calculate consistency percentage
  const consistencyRate = Math.round((completedDaysCount / totalDays) * 100);
  document.getElementById('trend-percentage').textContent = `${consistencyRate}% consistency`;

  // Selected Habit info
  const selectedTask = STATE.tasks.find(t => t.id === habitId);
  const taskName = selectedTask ? selectedTask.name : "Habit";
  
  // Set subtitle
  document.getElementById('chart-title-text').textContent = `${taskName} trend`;

  // Build/Update Chart.js instance
  const ctx = document.getElementById('analyticsLineChart').getContext('2d');
  
  if (STATE.chartInstance) {
    STATE.chartInstance.destroy();
  }

  // Gradient configuration
  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, 'rgba(139, 92, 246, 0.4)');
  gradient.addColorStop(1, 'rgba(139, 92, 246, 0.0)');

  STATE.chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Status (Done/Not Done)',
        data: chartData,
        borderColor: '#8b5cf6',
        borderWidth: 3,
        backgroundColor: gradient,
        fill: true,
        tension: 0.3,
        pointBackgroundColor: '#8b5cf6',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 1.5,
        pointRadius: 4,
        pointHoverRadius: 6,
        stepped: false // Normal line chart looks smooth and premium
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#1f1a36',
          titleColor: '#a78bfa',
          bodyColor: '#ffffff',
          borderColor: 'rgba(255,255,255,0.08)',
          borderWidth: 1,
          displayColors: false,
          callbacks: {
            title: function(context) {
              return `Day ${context[0].label}`;
            },
            label: function(context) {
              return context.raw === 1 ? '🎉 Done' : '❌ Incomplete';
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(255, 255, 255, 0.04)',
            borderColor: 'rgba(255, 255, 255, 0.08)'
          },
          ticks: {
            color: '#9ca3af',
            font: {
              family: 'Inter'
            }
          }
        },
        y: {
          min: -0.1,
          max: 1.1,
          grid: {
            color: 'rgba(255, 255, 255, 0.04)',
            borderColor: 'rgba(255, 255, 255, 0.08)'
          },
          ticks: {
            stepSize: 1,
            color: '#9ca3af',
            font: {
              family: 'Inter'
            },
            callback: function(value) {
              if (value === 1) return 'Done';
              if (value === 0) return 'Todo';
              return '';
            }
          }
        }
      }
    }
  });
}

// Manage Habits view updates
function updateManageHabitsList() {
  const container = document.getElementById('manage-habits-container');
  container.innerHTML = '';

  if (STATE.tasks.length === 0) {
    container.innerHTML = `<p class="text-muted" style="text-align: center; padding: 2rem;">No habits found. Use the form above to add a task.</p>`;
    return;
  }

  STATE.tasks.forEach(task => {
    const item = document.createElement('div');
    item.className = 'manage-habit-item';
    item.innerHTML = `
      <div class="habit-item-left">
        <span class="habit-item-title ${task.active ? '' : 'text-muted'}" style="${task.active ? '' : 'text-decoration: line-through;'}">
          ${escapeHTML(task.name)}
        </span>
        ${task.active ? '<span class="badge">Active</span>' : '<span class="badge" style="background-color:rgba(255,255,255,0.05); color:#6b7280; border-color:transparent;">Paused</span>'}
      </div>
      <div class="habit-item-actions">
        <button class="btn-icon toggle-active-btn" data-id="${task.id}" title="${task.active ? 'Pause Habit' : 'Resume Habit'}">
          <i data-lucide="${task.active ? 'pause' : 'play'}"></i>
        </button>
        <button class="btn-icon btn-icon-danger delete-btn" data-id="${task.id}" title="Delete Habit">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    `;

    // Toggle pause/active state
    item.querySelector('.toggle-active-btn').addEventListener('click', () => {
      task.active = !task.active;
      saveTasks();
      updateManageHabitsList();
      updateDailyView();
      populateAnalyticsFilters();
      lucide.createIcons();
    });

    // Delete habit
    item.querySelector('.delete-btn').addEventListener('click', () => {
      if (confirm(`Are you sure you want to delete "${task.name}"? This removes history for this task.`)) {
        STATE.tasks = STATE.tasks.filter(t => t.id !== task.id);
        saveTasks();
        
        // Cleanup progress maps from this task id to save storage
        Object.keys(STATE.progress).forEach(dateStr => {
          delete STATE.progress[dateStr][task.id];
        });
        saveProgress();

        updateManageHabitsList();
        updateDailyView();
        populateAnalyticsFilters();
        lucide.createIcons();
      }
    });

    container.appendChild(item);
  });

  lucide.createIcons();
}
