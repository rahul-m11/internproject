/**
 * Workspace Tasks Controller Logic
 * Minimalist professional theme with local storage persistence.
 */

document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // State Definition & Initial Data
    // ==========================================================================
    let tasks = [];
    let currentFilter = 'all'; // 'all' | 'active' | 'completed'
    let currentCategoryFilter = 'all';
    let currentSort = 'date-desc';
    let searchQuery = '';

    // Sample default tasks to showcase the professional UI on first load
    const DEFAULT_TASKS = [
        {
            id: '1',
            title: 'Design system specifications and layout components',
            completed: true,
            priority: 'High',
            category: 'Work',
            dueDate: getRelativeDate(1),
            createdAt: Date.now() - 3600000 * 24 // 1 day ago
        },
        {
            id: '2',
            title: 'Prepare project milestones and review deliverables',
            completed: false,
            priority: 'Medium',
            category: 'Work',
            dueDate: getRelativeDate(3),
            createdAt: Date.now() - 3600000 * 4 // 4 hours ago
        },
        {
            id: '3',
            title: 'Audit budget variance report for current quarter',
            completed: false,
            priority: 'Low',
            category: 'Finance',
            dueDate: getRelativeDate(0),
            createdAt: Date.now() - 600000 // 10 minutes ago
        }
    ];

    // ==========================================================================
    // DOM Element Selectors
    // ==========================================================================
    const taskForm = document.getElementById('new-task-form');
    const taskTitleInput = document.getElementById('task-title-input');
    const taskCategorySelect = document.getElementById('task-category-select');
    const taskDateInput = document.getElementById('task-date-input');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const searchInput = document.getElementById('search-input');
    
    // Stats elements
    const statTotal = document.getElementById('stat-total');
    const statActive = document.getElementById('stat-active');
    const statCompleted = document.getElementById('stat-completed');
    const progressPercentText = document.getElementById('progress-percent');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const categoryStatsList = document.getElementById('category-stats-list');
    
    // Filter & Sorting Controls
    const statusFilters = document.getElementById('status-filters');
    const categoryFilter = document.getElementById('category-filter');
    const sortSelect = document.getElementById('sort-select');
    const clearCompletedBtn = document.getElementById('clear-completed-btn');
    const themeToggle = document.getElementById('theme-toggle');

    // ==========================================================================
    // Initialize App
    // ==========================================================================
    function init() {
        // 1. Set default due date in the form to today
        const today = new Date().toISOString().split('T')[0];
        taskDateInput.value = today;

        // 2. Load theme from localStorage (defaulting to dark)
        const savedTheme = localStorage.getItem('theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);

        // 3. Load tasks from localStorage
        const savedTasks = localStorage.getItem('focusflow_tasks');
        if (savedTasks) {
            tasks = JSON.parse(savedTasks);
        } else {
            tasks = [...DEFAULT_TASKS];
            saveTasksToStorage();
        }

        // 4. Register Event Listeners
        registerEventListeners();

        // 5. Render UI
        render();
    }

    // Helper to get relative date string YYYY-MM-DD
    function getRelativeDate(daysOffset) {
        const d = new Date();
        d.setDate(d.getDate() + daysOffset);
        return d.toISOString().split('T')[0];
    }

    // ==========================================================================
    // Event Listeners Registration
    // ==========================================================================
    function registerEventListeners() {
        // Form submit to create a task
        taskForm.addEventListener('submit', handleAddTask);

        // Task List actions using Event Delegation
        taskList.addEventListener('click', handleTaskListClick);
        taskList.addEventListener('dblclick', handleTaskListDblClick);

        // Filters and Sorts
        statusFilters.addEventListener('click', handleStatusFilterClick);
        categoryFilter.addEventListener('change', (e) => {
            currentCategoryFilter = e.target.value;
            render();
        });
        sortSelect.addEventListener('change', (e) => {
            currentSort = e.target.value;
            render();
        });

        // Search Input
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.toLowerCase().trim();
            render();
        });

        // Clear Completed Tasks
        clearCompletedBtn.addEventListener('click', handleClearCompleted);

        // Theme Toggle
        themeToggle.addEventListener('click', toggleTheme);
    }

    // ==========================================================================
    // Core CRUD Logic
    // ==========================================================================

    // CREATE: Add new task
    function handleAddTask(e) {
        e.preventDefault();

        const title = taskTitleInput.value.trim();
        if (!title) return;

        const category = taskCategorySelect.value;
        const dueDate = taskDateInput.value;
        
        // Find checked priority
        const checkedPrioElement = document.querySelector('input[name="priority"]:checked');
        const priority = checkedPrioElement ? checkedPrioElement.value : 'Medium';

        const newTask = {
            id: Date.now().toString(),
            title: sanitizeHTML(title),
            completed: false,
            priority,
            category,
            dueDate,
            createdAt: Date.now()
        };

        tasks.push(newTask);
        saveTasksToStorage();
        render();

        // Reset form inputs (title and date reset to today)
        taskTitleInput.value = '';
        taskTitleInput.focus();
        const today = new Date().toISOString().split('T')[0];
        taskDateInput.value = today;
    }

    // READ & UPDATE & DELETE: Handle List Interactions using Event Delegation
    function handleTaskListClick(e) {
        const target = e.target;
        const taskItem = target.closest('.task-item');
        if (!taskItem) return;

        const taskId = taskItem.dataset.id;
        const task = tasks.find(t => t.id === taskId);
        if (!task) return;

        // Toggle checkbox (Complete status)
        if (target.classList.contains('checkbox-input')) {
            task.completed = target.checked;
            saveTasksToStorage();
            
            // Toggle visual class immediately for smooth UX
            if (task.completed) {
                taskItem.classList.add('completed');
            } else {
                taskItem.classList.remove('completed');
            }
            updateStatsDashboard();
        }

        // Delete button
        if (target.closest('.delete-btn')) {
            taskItem.classList.add('removing');
            taskItem.addEventListener('animationend', () => {
                tasks = tasks.filter(t => t.id !== taskId);
                saveTasksToStorage();
                render();
            }, { once: true });
        }

        // Edit button
        if (target.closest('.edit-btn')) {
            startEditingTask(taskItem, task);
        }
    }

    // Inline editing triggers on double click
    function handleTaskListDblClick(e) {
        const target = e.target;
        const titleSpan = target.closest('.task-title');
        if (!titleSpan) return;

        const taskItem = titleSpan.closest('.task-item');
        const taskId = taskItem.dataset.id;
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            startEditingTask(taskItem, task);
        }
    }

    // Inline edit worker
    function startEditingTask(taskItem, task) {
        const titleWrapper = taskItem.querySelector('.task-title-wrapper');
        const originalTitle = taskItem.querySelector('.task-title');
        
        // Return early if already editing
        if (taskItem.querySelector('.task-edit-input')) return;

        const originalText = task.title;

        // Create edit input element
        const editInput = document.createElement('input');
        editInput.type = 'text';
        editInput.className = 'task-edit-input';
        editInput.value = originalText;
        
        // Swap visual title with input
        originalTitle.style.display = 'none';
        titleWrapper.appendChild(editInput);
        editInput.focus();
        editInput.select();

        // Listen for save triggers: Enter key or Focus Loss (Blur)
        const saveEdit = () => {
            const newText = editInput.value.trim();
            if (newText && newText !== originalText) {
                task.title = sanitizeHTML(newText);
                saveTasksToStorage();
                render();
            } else {
                // Revert
                editInput.remove();
                originalTitle.style.display = 'block';
            }
        };

        const cancelEdit = () => {
            editInput.remove();
            originalTitle.style.display = 'block';
        };

        editInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                saveEdit();
            } else if (e.key === 'Escape') {
                cancelEdit();
            }
        });

        editInput.addEventListener('blur', saveEdit);
    }

    // Clear completed tasks from state
    function handleClearCompleted() {
        const completedTasksCount = tasks.filter(t => t.completed).length;
        if (completedTasksCount === 0) return;

        const completedItems = taskList.querySelectorAll('.task-item.completed');
        if (completedItems.length > 0) {
            let animationsFinished = 0;
            completedItems.forEach(item => {
                item.classList.add('removing');
                item.addEventListener('animationend', () => {
                    animationsFinished++;
                    if (animationsFinished === completedItems.length) {
                        tasks = tasks.filter(t => !t.completed);
                        saveTasksToStorage();
                        render();
                    }
                }, { once: true });
            });
        } else {
            tasks = tasks.filter(t => !t.completed);
            saveTasksToStorage();
            render();
        }
    }

    // ==========================================================================
    // Theme Management
    // ==========================================================================
    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    }

    // ==========================================================================
    // Storage & State Sync
    // ==========================================================================
    function saveTasksToStorage() {
        localStorage.setItem('focusflow_tasks', JSON.stringify(tasks));
    }

    // ==========================================================================
    // Filters & Sorting Helper Logic
    // ==========================================================================
    function handleStatusFilterClick(e) {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;

        statusFilters.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');
        currentFilter = pill.dataset.filter;

        render();
    }

    function getFilteredAndSortedTasks() {
        let result = tasks.filter(task => {
            const matchesSearch = task.title.toLowerCase().includes(searchQuery) ||
                                  task.category.toLowerCase().includes(searchQuery);
            return matchesSearch;
        });

        if (currentFilter === 'active') {
            result = result.filter(task => !task.completed);
        } else if (currentFilter === 'completed') {
            result = result.filter(task => task.completed);
        }

        if (currentCategoryFilter !== 'all') {
            result = result.filter(task => task.category === currentCategoryFilter);
        }

        result.sort((a, b) => {
            if (currentSort === 'date-desc') {
                return b.createdAt - a.createdAt;
            } else if (currentSort === 'date-asc') {
                return a.createdAt - b.createdAt;
            } else if (currentSort === 'due-date') {
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                return new Date(a.dueDate) - new Date(b.dueDate);
            } else if (currentSort === 'priority-desc') {
                const priorityWeight = { 'High': 3, 'Medium': 2, 'Low': 1 };
                return priorityWeight[b.priority] - priorityWeight[a.priority];
            }
            return 0;
        });

        return result;
    }

    // ==========================================================================
    // Rendering Methods
    // ==========================================================================
    function render() {
        const displayedTasks = getFilteredAndSortedTasks();
        taskList.innerHTML = '';

        if (displayedTasks.length === 0) {
            emptyState.style.display = 'flex';
        } else {
            emptyState.style.display = 'none';
            displayedTasks.forEach(task => {
                const taskCardHTML = createTaskCardHTML(task);
                taskList.insertAdjacentHTML('beforeend', taskCardHTML);
            });
        }

        lucide.createIcons();
        updateStatsDashboard();
    }

    // Generates the HTML snippet for a task card
    function createTaskCardHTML(task) {
        const isOverdue = checkIfOverdue(task.dueDate) && !task.completed;
        const formattedDate = formatTaskDate(task.dueDate);

        // Priority badges mapping
        const priorityClassMap = {
            'Low': 'pill-prio-low',
            'Medium': 'pill-prio-medium',
            'High': 'pill-prio-high'
        };

        const categoryIconMap = {
            'Personal': 'user',
            'Work': 'briefcase',
            'Shopping': 'shopping-bag',
            'Health': 'activity',
            'Finance': 'dollar-sign',
            'Other': 'hash'
        };

        const catIcon = categoryIconMap[task.category] || 'tag';
        const prioClass = priorityClassMap[task.priority] || 'pill-prio-medium';

        return `
            <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                <div class="task-item-left">
                    <label class="custom-checkbox">
                        <input type="checkbox" class="checkbox-input" ${task.completed ? 'checked' : ''}>
                        <span class="checkmark"></span>
                    </label>
                    <div class="task-details">
                        <div class="task-title-wrapper">
                            <span class="task-title" title="Double click to edit">${task.title}</span>
                        </div>
                        <div class="task-meta-row">
                            <!-- Category Badge -->
                            <span class="pill">
                                <i data-lucide="${catIcon}"></i>
                                <span>${task.category}</span>
                            </span>
                            <!-- Priority Badge -->
                            <span class="pill ${prioClass}">
                                <i data-lucide="alert-circle"></i>
                                <span>${task.priority} Priority</span>
                            </span>
                            <!-- Due Date Badge -->
                            ${task.dueDate ? `
                                <span class="pill pill-due-date ${isOverdue ? 'overdue' : ''}">
                                    <i data-lucide="calendar"></i>
                                    <span>${formattedDate}${isOverdue ? ' (Overdue)' : ''}</span>
                                </span>
                            ` : ''}
                        </div>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="action-btn edit-btn" aria-label="Edit Task">
                        <i data-lucide="pencil"></i>
                    </button>
                    <button class="action-btn delete-btn" aria-label="Delete Task">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </li>
        `;
    }

    // Computes completion stats, category metrics, and drives linear progress bar
    function updateStatsDashboard() {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const active = total - completed;
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        // 1. Text variables
        statTotal.textContent = total;
        statActive.textContent = active;
        statCompleted.textContent = completed;
        progressPercentText.textContent = `${completionRate}%`;

        // 2. Linear Progress Bar
        progressBarFill.style.width = `${completionRate}%`;

        // 3. Category distribution panel
        updateCategoryBreakdownStats();
    }

    function updateCategoryBreakdownStats() {
        categoryStatsList.innerHTML = '';
        
        const categories = ['Work', 'Personal', 'Shopping', 'Health', 'Finance', 'Other'];
        
        categories.forEach(cat => {
            const catTasks = tasks.filter(t => t.category === cat);
            const totalCat = catTasks.length;
            if (totalCat === 0) return;

            const completedCat = catTasks.filter(t => t.completed).length;
            const completionPercent = Math.round((completedCat / totalCat) * 100);

            const catRowHTML = `
                <div class="category-stat-row">
                    <div class="cat-stat-info">
                        <span class="cat-stat-name">
                            <span class="cat-dot"></span>
                            <span>${cat}</span>
                        </span>
                        <span class="cat-stat-count">${completedCat}/${totalCat} (${completionPercent}%)</span>
                    </div>
                    <div class="cat-progress-bar">
                        <div class="cat-progress-fill" style="width: ${completionPercent}%"></div>
                    </div>
                </div>
            `;
            categoryStatsList.insertAdjacentHTML('beforeend', catRowHTML);
        });
    }

    // ==========================================================================
    // Utility Helpers
    // ==========================================================================
    
    function checkIfOverdue(dueDateString) {
        if (!dueDateString) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = new Date(dueDateString);
        due.setHours(0, 0, 0, 0);
        return due < today;
    }

    function formatTaskDate(dateString) {
        if (!dateString) return '';
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const targetDate = new Date(dateString);
        targetDate.setHours(0, 0, 0, 0);

        const diffTime = targetDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Tomorrow';
        if (diffDays === -1) return 'Yesterday';

        const options = { month: 'short', day: 'numeric' };
        if (targetDate.getFullYear() !== today.getFullYear()) {
            options.year = 'numeric';
        }
        return targetDate.toLocaleDateString(undefined, options);
    }

    function sanitizeHTML(str) {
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

    // Start execution
    init();
});
