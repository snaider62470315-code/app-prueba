document.addEventListener('DOMContentLoaded', () => {
    // ========================================
    // CUSTOM DIALOG SYSTEM (replaces native prompt/confirm/alert)
    // ========================================

    function showCustomDialog({ title, message, placeholder, showInput, showCancel, isDanger }) {
        return new Promise((resolve) => {
            const overlay = document.getElementById('custom-dialog');
            const titleEl = document.getElementById('custom-dialog-title');
            const messageEl = document.getElementById('custom-dialog-message');
            const inputEl = document.getElementById('custom-dialog-input');
            const cancelBtn = document.getElementById('custom-dialog-cancel');
            const okBtn = document.getElementById('custom-dialog-ok');

            titleEl.textContent = title || '';
            messageEl.textContent = message || '';
            inputEl.value = '';
            inputEl.placeholder = placeholder || '';
            inputEl.style.display = showInput ? 'block' : 'none';
            cancelBtn.style.display = showCancel ? 'inline-flex' : 'none';

            // Reset button classes
            okBtn.className = 'custom-dialog-btn btn-ok';
            if (isDanger) {
                okBtn.className = 'custom-dialog-btn btn-danger';
            }

            overlay.style.display = 'flex';

            if (showInput) {
                setTimeout(() => inputEl.focus(), 100);
            }

            // Clean up old listeners
            const newOkBtn = okBtn.cloneNode(true);
            okBtn.parentNode.replaceChild(newOkBtn, okBtn);
            const newCancelBtn = cancelBtn.cloneNode(true);
            cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);

            // Handle Enter key on input
            const handleKeydown = (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    cleanup();
                    resolve(showInput ? inputEl.value : true);
                } else if (e.key === 'Escape') {
                    cleanup();
                    resolve(showInput ? null : false);
                }
            };

            const cleanup = () => {
                overlay.style.display = 'none';
                document.removeEventListener('keydown', handleKeydown);
            };

            document.addEventListener('keydown', handleKeydown);

            newOkBtn.addEventListener('click', () => {
                cleanup();
                resolve(showInput ? inputEl.value : true);
            });

            newCancelBtn.addEventListener('click', () => {
                cleanup();
                resolve(showInput ? null : false);
            });

            // Click outside to cancel
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    cleanup();
                    resolve(showInput ? null : false);
                }
            }, { once: true });
        });
    }

    function customPrompt(title, placeholder) {
        return showCustomDialog({
            title: title,
            message: '',
            placeholder: placeholder || 'Escribe aquí...',
            showInput: true,
            showCancel: true,
            isDanger: false
        });
    }

    function customConfirm(title, message, isDanger) {
        return showCustomDialog({
            title: title,
            message: message || '',
            showInput: false,
            showCancel: true,
            isDanger: isDanger || false
        });
    }

    function customAlert(title, message) {
        return showCustomDialog({
            title: title,
            message: message || '',
            showInput: false,
            showCancel: false,
            isDanger: false
        });
    }

    // ========================================
    // USER PREFERENCES & ONBOARDING
    // ========================================

    // Load or initialize user preferences
    let userPrefs = JSON.parse(localStorage.getItem('userPreferences'));

    if (!userPrefs) {
        // First time user - show onboarding
        userPrefs = {
            name: '',
            theme: 'dark',
            hasCompletedOnboarding: false
        };
        localStorage.setItem('userPreferences', JSON.stringify(userPrefs));
    }

    // Apply saved theme
    document.body.setAttribute('data-theme', userPrefs.theme);

    // Show/hide onboarding screen
    const onboardingScreen = document.getElementById('onboarding-screen');
    const appContainer = document.querySelector('.app-container');

    if (!userPrefs.hasCompletedOnboarding) {
        onboardingScreen.classList.remove('hidden');
        appContainer.style.display = 'none';
    } else {
        onboardingScreen.classList.add('hidden');
        appContainer.style.display = 'flex';
        updateGreeting();
    }

    // Theme selector functionality
    const themeOptions = document.querySelectorAll('.theme-option');
    themeOptions.forEach(option => {
        option.addEventListener('click', () => {
            // Remove active class from all
            themeOptions.forEach(opt => opt.classList.remove('active'));
            // Add active to clicked
            option.classList.add('active');
            // Get theme value
            const selectedTheme = option.getAttribute('data-theme');
            // Apply theme immediately for preview
            document.body.setAttribute('data-theme', selectedTheme);
            userPrefs.theme = selectedTheme;
        });
    });

    // Start button functionality
    const startBtn = document.getElementById('start-app-btn');
    const nameInput = document.getElementById('user-name-input');

    startBtn.addEventListener('click', () => {
        const userName = nameInput.value.trim();

        if (!userName) {
            customAlert('⚠️ Campo requerido', 'Por favor, ingresa tu nombre para continuar.');
            nameInput.focus();
            return;
        }

        // Save user preferences
        userPrefs.name = userName;
        userPrefs.hasCompletedOnboarding = true;
        localStorage.setItem('userPreferences', JSON.stringify(userPrefs));

        // Hide onboarding, show app
        onboardingScreen.classList.add('hidden');
        appContainer.style.display = 'flex';

        // Update greeting
        updateGreeting();
    });

    // Function to update personalized greeting
    function updateGreeting() {
        const greetingEl = document.getElementById('user-greeting');
        const nameDisplayEl = document.getElementById('user-name-display');

        if (userPrefs.name) {
            const hour = new Date().getHours();
            let greeting = 'Hola';

            if (hour < 12) {
                greeting = 'Buenos días';
            } else if (hour < 19) {
                greeting = 'Buenas tardes';
            } else {
                greeting = 'Buenas noches';
            }

            greetingEl.textContent = `${greeting}, ${userPrefs.name}`;
            nameDisplayEl.textContent = `Tus Hábitos`;
        }
    }

    // ========================================
    // SETTINGS MODAL
    // ========================================

    const settingsModal = document.getElementById('settings-modal');
    const openSettingsBtn = document.getElementById('open-settings-btn');
    let originalTheme = userPrefs.theme;
    let originalName = userPrefs.name;

    // Open settings modal
    if (openSettingsBtn) {
        openSettingsBtn.addEventListener('click', () => {
            originalTheme = userPrefs.theme;
            originalName = userPrefs.name;
            loadSettingsModal();
            settingsModal.style.display = 'flex';
            setTimeout(() => lucide.createIcons(), 50);
        });
    }

    // Close settings modal
    window.closeSettingsModal = () => {
        // Restore original theme if user didn't save
        document.body.setAttribute('data-theme', userPrefs.theme);
        settingsModal.style.display = 'none';
    };

    // Close on outside click
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) {
            closeSettingsModal();
        }
    });

    // Load current settings into the modal
    function loadSettingsModal() {
        const settingsNameInput = document.getElementById('settings-name');
        const themeButtons = document.querySelectorAll('.theme-btn');

        if (settingsNameInput && userPrefs.name) {
            settingsNameInput.value = userPrefs.name;
        }

        // Highlight active theme
        themeButtons.forEach(btn => {
            const btnTheme = btn.getAttribute('data-theme');
            if (btnTheme === userPrefs.theme) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    // Theme button click handlers in settings modal
    const settingsThemeButtons = document.querySelectorAll('.theme-btn');
    settingsThemeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active from all
            settingsThemeButtons.forEach(b => b.classList.remove('active'));
            // Add active to clicked
            btn.classList.add('active');
            // NO PREVIEW - only visual selection, theme applies on save
        });
    });

    // Save settings button
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', () => {
            const settingsNameInput = document.getElementById('settings-name');
            const newName = settingsNameInput.value.trim();

            if (!newName) {
                customAlert('⚠️ Campo requerido', 'Por favor, ingresa tu nombre.');
                settingsNameInput.focus();
                return;
            }

            // Get selected theme
            const activeThemeBtn = document.querySelector('.theme-btn.active');
            const newTheme = activeThemeBtn ? activeThemeBtn.getAttribute('data-theme') : userPrefs.theme;

            // Update preferences
            userPrefs.name = newName;
            userPrefs.theme = newTheme;
            localStorage.setItem('userPreferences', JSON.stringify(userPrefs));

            // Apply theme
            document.body.setAttribute('data-theme', newTheme);

            // Update greeting
            updateGreeting();

            // Close modal
            closeSettingsModal();

            // Show success message
            customAlert('✅ Guardado', 'Cambios guardados correctamente.');
        });
    }


    // ========================================
    // ORIGINAL APP LOGIC
    // ========================================

    // --- State Management ---
    const defaultData = {
        habits: [], // Start empty
        strategyMatrix: [
            {
                area: "Fitness",
                objectives: [],
                daily: [],
                weekly: [],
                monthly: []
            },
            {
                area: "Finanzas",
                objectives: [],
                daily: [],
                weekly: [],
                monthly: []
            },
            {
                area: "Aventura",
                objectives: [],
                daily: [],
                weekly: [],
                monthly: []
            },
            {
                area: "Superación",
                objectives: [],
                daily: [],
                weekly: [],
                monthly: []
            },
            {
                area: "Relaciones",
                objectives: [],
                daily: [],
                weekly: [],
                monthly: []
            },
            {
                area: "Trabajo",
                objectives: [],
                daily: [],
                weekly: [],
                monthly: []
            }
        ],
        notes: "",
        startDate: new Date().toISOString()
    };

    // Load data
    let appData = JSON.parse(localStorage.getItem('habitTrackerData'));

    // --- One-time Migration for "Clean Slate" ---
    // We check if we've already performed the cleaner. 
    const hasResetKey = localStorage.getItem('has_performed_clean_reset_v1');

    if (!appData || !hasResetKey) {
        // If no data OR we haven't done the requested reset yet:
        console.log("Performing one-time clean reset...");
        appData = defaultData;
        localStorage.setItem('has_performed_clean_reset_v1', 'true');
        localStorage.setItem('habitTrackerData', JSON.stringify(appData));
    }

    let currentDate = new Date();
    let currentMonth = currentDate.getMonth();
    let currentYear = currentDate.getFullYear();

    // --- DOM Elements ---
    const views = {
        dashboard: document.getElementById('dashboard'),
        tracker: document.getElementById('tracker'),
        goals: document.getElementById('goals'),
        work: document.getElementById('work'),
        finance: document.getElementById('finance')
    };

    // --- Navigation ---
    window.switchTab = (tabId) => {
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.classList.remove('active');
            // Fix: more robust check for active sidebar item
            const span = item.querySelector('span');
            if (span) {
                const text = span.innerText.toLowerCase();
                // Mapping for your sidebar text vs tabId
                if (
                    (tabId === 'dashboard' && text.includes('dashboard')) ||
                    (tabId === 'tracker' && text.includes('hábitos')) ||
                    (tabId === 'matrix' && (text.includes('dashboard') || text.includes('resumen'))) ||
                    (tabId === 'finance' && text.includes('finanzas')) ||
                    (tabId === 'work' && (text.includes('trabajo') || text.includes('estrategia'))) ||
                    (tabId === 'goals' && text.includes('metas'))
                ) {
                    item.classList.add('active');
                }
            }
        });

        // Update mobile bottom nav
        const mobileNavItems = document.querySelectorAll('.mobile-nav-item');
        mobileNavItems.forEach(item => {
            item.classList.remove('active');
            if (item.getAttribute('data-tab') === tabId) {
                item.classList.add('active');
            }
        });

        Object.keys(views).forEach(key => {
            if (views[key]) {
                views[key].style.display = key === tabId ? 'block' : 'none';
                if (key === tabId) views[key].classList.add('active');
                else views[key].classList.remove('active');
            }
        });

        // BUGFIX: Force hide finance sub-views if not on finance
        const financeMonthly = document.getElementById('finance-monthly');
        if (financeMonthly && tabId !== 'finance') {
            financeMonthly.style.display = 'none';
        }

        const titles = { tracker: 'Hábitos', matrix: 'Dashboard', finance: 'Finanzas', work: 'Estrategia', goals: 'Metas' };
        document.getElementById('page-title').innerText = titles[tabId] || 'Habit Tracker';
    };

    // --- Auto Resize Textarea ---
    window.autoResize = (textarea) => {
        textarea.style.height = 'auto'; // Reset height
        textarea.style.height = (textarea.scrollHeight) + 'px'; // Set to scroll height
    };

    // --- Persist Data Helper ---
    function saveData() {
        localStorage.setItem('habitTrackerData', JSON.stringify(appData));
        calculateCharts();
    }

    // --- Tracker Logic ---
    const monthDisplay = document.getElementById('tracker-month-display');
    const habitTableHead = document.querySelector('#habit-table thead tr');
    const habitTableBody = document.getElementById('habit-table-body');
    const noteArea = document.getElementById('notes-area');
    const dailyChartsRow = document.getElementById('daily-charts-row');

    // Notes
    noteArea.value = appData.notes || "";
    noteArea.addEventListener('input', (e) => {
        appData.notes = e.target.value;
        saveData();
    });

    function getDaysInMonth(month, year) {
        return new Date(year, month + 1, 0).getDate();
    }

    function renderTracker() {
        const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
        monthDisplay.innerText = `${monthNames[currentMonth]} ${currentYear}`;

        const daysInMonth = getDaysInMonth(currentMonth, currentYear);

        while (habitTableHead.children.length > 1) {
            habitTableHead.removeChild(habitTableHead.lastChild);
        }

        dailyChartsRow.innerHTML = '';

        for (let i = 1; i <= daysInMonth; i++) {
            const th = document.createElement('th');
            th.className = 'day-header';
            th.innerText = i;
            habitTableHead.appendChild(th);

            const barContainer = document.createElement('div');
            barContainer.className = 'bar-container';
            const bar = document.createElement('div');
            bar.className = 'bar';
            bar.id = `bar-${i}`;
            bar.style.height = '0%';
            barContainer.appendChild(bar);
            dailyChartsRow.appendChild(barContainer);
        }

        habitTableBody.innerHTML = '';
        appData.habits.forEach((habit, index) => {
            const row = document.createElement('tr');

            const nameCell = document.createElement('td');
            nameCell.innerHTML = `
                <span>${habit}</span>
                <button class="delete-btn" title="Eliminar hábito" onclick="deleteHabit(${index})">
                    <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
                </button>
            `;
            row.appendChild(nameCell);

            for (let day = 1; day <= daysInMonth; day++) {
                const cell = document.createElement('td');
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.className = 'tracker-checkbox';

                const storageKey = `habit_${habit}_${currentYear}_${currentMonth}_${day}`;

                if (localStorage.getItem(storageKey) === 'true') {
                    checkbox.checked = true;
                }

                checkbox.addEventListener('change', (e) => {
                    localStorage.setItem(storageKey, e.target.checked);
                    calculateDailyProgress(day, daysInMonth);
                    calculateCharts();
                });

                cell.appendChild(checkbox);
                row.appendChild(cell);
            }
            habitTableBody.appendChild(row);
        });

        lucide.createIcons();
        calculateAllDailyProgress(daysInMonth);
        calculateCharts();
    }

    function calculateDailyProgress(day, daysInMonth) {
        let totalHabits = appData.habits.length;
        if (totalHabits === 0) return;

        let completed = 0;
        appData.habits.forEach(habit => {
            const key = `habit_${habit}_${currentYear}_${currentMonth}_${day}`;
            if (localStorage.getItem(key) === 'true') completed++;
        });

        const percentage = (completed / totalHabits) * 100;
        const bar = document.getElementById(`bar-${day}`);
        if (bar) {
            bar.style.height = `${percentage}%`;
            bar.style.backgroundColor = percentage === 100 ? '#FFD700' : 'var(--success-green)';
        }
    }

    function calculateAllDailyProgress(daysInMonth) {
        for (let i = 1; i <= daysInMonth; i++) {
            calculateDailyProgress(i, daysInMonth);
        }
    }

    function calculateCharts() {
        const daysInMonth = getDaysInMonth(currentMonth, currentYear);
        let totalHabits = appData.habits.length;

        let monthlyPercent = 0;
        let weeklyPercent = 0;
        let currentStreak = 0;
        let maxStreak = 0;
        let totalChecks = 0;
        let totalDaysPerfect = 0;

        if (totalHabits > 0) {
            let today = new Date().getDate();

            // 1. Monitor Progress & Total Checks
            for (let i = 1; i <= daysInMonth; i++) {
                let dailyChecks = 0;
                appData.habits.forEach(habit => {
                    const key = `habit_${habit}_${currentYear}_${currentMonth}_${i}`;
                    if (localStorage.getItem(key) === 'true') dailyChecks++;
                });

                totalChecks += dailyChecks;
                if (dailyChecks === totalHabits) totalDaysPerfect++;
            }

            let totalPotential = totalHabits * daysInMonth;
            if (totalPotential > 0) {
                monthlyPercent = Math.round((totalChecks / totalPotential) * 100);
            }

            weeklyPercent = monthlyPercent;

            // 2. Streaks Calculation (Strict: All habits must be done)
            // We need to scan the whole month (or history) to find streaks.
            // For simplicity, we scan this month. To do it properly across months requires more data, 
            // but for now we stick to current view or basic logic. 
            // Better: Scan from day 1 to today for Max Streak, and backwards from today for Current.

            // Calculate Current Streak (Backwards from today)
            let streakActive = true;
            let checkDay = today;

            // Check if today is perfect. If not, streak might still be active from yesterday.
            // But if today is PARTIALLY done, it's not perfect yet.
            // Logic: strictly check previous days. Today counts if perfect. 

            let todayPerfect = false;
            let todayChecks = 0;
            appData.habits.forEach(habit => {
                if (localStorage.getItem(`habit_${habit}_${currentYear}_${currentMonth}_${today}`) === 'true') todayChecks++;
            });
            if (todayChecks === totalHabits) todayPerfect = true;

            if (!todayPerfect) {
                checkDay = today - 1; // Start checking from yesterday
            }

            while (checkDay > 0 && streakActive) {
                let dayChecks = 0;
                appData.habits.forEach(habit => {
                    if (localStorage.getItem(`habit_${habit}_${currentYear}_${currentMonth}_${checkDay}`) === 'true') dayChecks++;
                });

                if (dayChecks === totalHabits) { // STRICT: Must equal totalHabits
                    currentStreak++;
                } else {
                    streakActive = false;
                }
                checkDay--;
            }

            // Calculate Max Streak (Forward scan of this month)
            // Note: This only scans current month. For full history, we'd need more complex storage.
            // Assuming simplified "Max Streak of Month" for now.
            let tempStreak = 0;
            for (let d = 1; d <= daysInMonth; d++) {
                let dChecks = 0;
                appData.habits.forEach(habit => {
                    if (localStorage.getItem(`habit_${habit}_${currentYear}_${currentMonth}_${d}`) === 'true') dChecks++;
                });

                if (dChecks === totalHabits) {
                    tempStreak++;
                } else {
                    if (tempStreak > maxStreak) maxStreak = tempStreak;
                    tempStreak = 0;
                }
            }
            if (tempStreak > maxStreak) maxStreak = tempStreak; // Check end of month

            // Update Max if Current is higher (edge case)
            if (currentStreak > maxStreak) maxStreak = currentStreak;
        }

        // --- UPDATE TRACKER CHARTS ---
        const monthlyPie = document.getElementById('monthly-pie');
        const monthlyText = document.getElementById('monthly-text');
        if (monthlyPie) monthlyPie.style.setProperty('--p', monthlyPercent);
        if (monthlyText) monthlyText.innerText = `${monthlyPercent}%`;

        const weeklyPie = document.getElementById('weekly-pie');
        const weeklyText = document.getElementById('weekly-text');
        if (weeklyPie) weeklyPie.style.setProperty('--p', weeklyPercent);
        if (weeklyText) weeklyText.innerText = `${weeklyPercent}%`;

        // Tracker shows Current Streak -> Now Max Streak (User Request)
        const streakCountUi = document.getElementById('streak-count');
        if (streakCountUi) streakCountUi.innerText = maxStreak;

        // --- UPDATE DASHBOARD KPIs ---
        // User asked: "se cambia el numero de racha si supero esos 4" -> Implies Max Streak display
        const kpiStreak = document.getElementById('kpi-streak');
        if (kpiStreak) {
            // Display Max Streak as primary, or Current?
            // "mi racha sera de 4" (My streak [record] will be 4).
            // Let's show Max Streak here to satisfy the request.
            kpiStreak.innerText = maxStreak;
            // Optional: add visual cue it's Max? Text says "Racha Actual" in HTML. 
            // I'll update the label in HTML to "Racha Record" via JS or separate edit
        }

        const kpiCompleted = document.getElementById('kpi-completed');
        if (kpiCompleted) kpiCompleted.innerText = totalChecks;

        const kpiEfficiency = document.getElementById('kpi-efficiency');
        if (kpiEfficiency) kpiEfficiency.innerText = `${monthlyPercent}%`;

        const kpiAnnual = document.getElementById('kpi-annual-progress');
        if (kpiAnnual) kpiAnnual.innerText = `${monthlyPercent}%`;
    }

    // --- Global Functions ---
    window.promptAddHabit = async () => {
        const name = await customPrompt('➕ Nuevo Hábito', 'Nombre del hábito...');
        if (name) {
            appData.habits.push(name);
            saveData();
            renderTracker();
        }
    };

    window.deleteHabit = async (index) => {
        const confirmed = await customConfirm('🗑️ Eliminar Hábito', `¿Eliminar hábito "${appData.habits[index]}"?`, true);
        if (confirmed) {
            appData.habits.splice(index, 1);
            saveData();
            renderTracker();
        }
    };

    // --- GOALS MATRIX LOGIC ---
    function renderMatrix() {
        const tbody = document.getElementById('matrix-body');
        tbody.innerHTML = '';

        appData.strategyMatrix.forEach((row, rowIndex) => {
            const tr = document.createElement('tr');

            // Area (Column 1)
            tr.innerHTML = `
                <td>
                    ${row.area}
                    <button class="btn-delete-area" onclick="deleteArea(${rowIndex})" style="margin-left:5px; color:#444; border:none; background:none; cursor:pointer;" title="Eliminar Área">✖</button>
                </td>
            `;

            // Columns: Objectives, Daily, Weekly, Monthly
            const keys = ['objectives', 'daily', 'weekly', 'monthly'];

            keys.forEach(key => {
                const td = document.createElement('td');

                // List Items
                const ul = document.createElement('ul');
                ul.className = 'editable-list';
                row[key].forEach((text, itemIndex) => {
                    const li = document.createElement('li');
                    li.innerHTML = `
                        ${text} 
                        <span style="color:#666; cursor:pointer; font-size:10px; margin-left:8px;" onclick="deleteMatrixItem(${rowIndex}, '${key}', ${itemIndex})">✖</span>
                    `;
                    ul.appendChild(li);
                });
                td.appendChild(ul);

                // Add Button
                const addBtn = document.createElement('button');
                addBtn.className = 'add-item-btn-tiny';
                addBtn.innerHTML = '+ Añadir item';
                addBtn.onclick = () => promptAddMatrixItem(rowIndex, key);
                td.appendChild(addBtn);

                tr.appendChild(td);
            });

            tbody.appendChild(tr);
        });
    }

    // Matrix Actions
    window.promptAddArea = async () => {
        const name = await customPrompt('➕ Nueva Área', 'Nombre del área (ej. Negocios, Salud)...');
        if (name) {
            appData.strategyMatrix.push({
                area: name,
                objectives: [],
                daily: [],
                weekly: [],
                monthly: []
            });
            saveData();
            renderMatrix();
        }
    };

    window.deleteArea = async (index) => {
        const confirmed = await customConfirm('🗑️ Eliminar Área', `¿Eliminar toda la área "${appData.strategyMatrix[index].area}"?`, true);
        if (confirmed) {
            appData.strategyMatrix.splice(index, 1);
            saveData();
            renderMatrix();
        }
    };

    // --- FINANCE MODULE LOGIC ---

    // Initialize Finance Data if missing
    const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

    if (!appData.finance) {
        // Fix: Use Array.from to create distinct objects for each month
        appData.finance = {
            income: Array.from({ length: 12 }, () => ({ budget: 0, actual: 0 })),
            bills: Array.from({ length: 12 }, () => ({ budget: 0, actual: 0 })),
            expenses: Array.from({ length: 12 }, () => ({ budget: 0, actual: 0 })),
            savings: Array.from({ length: 12 }, () => ({ budget: 0, actual: 0 }))
        };
        saveData();
    } else {
        // Migration fix for existing bad data (linked references)
        // We re-create the arrays to ensure no shared references exist
        ['income', 'bills', 'expenses', 'savings'].forEach(cat => {
            if (appData.finance[cat]) {
                appData.finance[cat] = appData.finance[cat].map(item => ({ ...item }));
            }
        });
    }

    function renderFinance() {
        renderFinanceTable('income', 'body-income', 'total-budget-income', 'total-actual-income');
        renderFinanceTable('bills', 'body-bills', 'total-budget-bills', 'total-actual-bills');
        renderFinanceTable('expenses', 'body-expenses', 'total-budget-expenses', 'total-actual-expenses');
        renderFinanceTable('savings', 'body-savings', 'total-budget-savings', 'total-actual-savings');
        renderFinanceTable('debt', 'body-debt', 'total-budget-debt', 'total-actual-debt');
    }

    function renderFinanceTable(category, bodyId, totalBudgetId, totalActualId) {
        const tbody = document.getElementById(bodyId);
        if (!tbody) return;
        tbody.innerHTML = '';

        let sumBudget = 0;
        let sumActual = 0;

        appData.finance[category].forEach((row, index) => {
            const tr = document.createElement('tr');

            // Month
            tr.innerHTML = `<td>${months[index]}</td>`;

            // Budget Input
            const tdBudget = document.createElement('td');
            const inputBudget = document.createElement('input');
            inputBudget.type = 'number';
            inputBudget.className = 'finance-input';
            inputBudget.value = row.budget || '';
            inputBudget.placeholder = "0.00";
            inputBudget.onchange = (e) => updateFinance(category, index, 'budget', e.target.value);
            tdBudget.appendChild(inputBudget);
            tr.appendChild(tdBudget);

            // Actual Input
            const tdActual = document.createElement('td');
            const inputActual = document.createElement('input');
            inputActual.type = 'number';
            inputActual.className = 'finance-input';
            inputActual.value = row.actual || '';
            inputActual.placeholder = "0.00";
            inputActual.onchange = (e) => updateFinance(category, index, 'actual', e.target.value);
            tdActual.appendChild(inputActual);
            tr.appendChild(tdActual);

            tbody.appendChild(tr);

            sumBudget += parseFloat(row.budget || 0);
            sumActual += parseFloat(row.actual || 0);
        });

        // Update Totals
        const elTB = document.getElementById(totalBudgetId);
        if (elTB) elTB.innerText = `S/ ${sumBudget.toFixed(2)}`;
        const elTA = document.getElementById(totalActualId);
        if (elTA) elTA.innerText = `S/ ${sumActual.toFixed(2)}`;
    }

    window.updateFinance = (category, monthIndex, field, value) => {
        appData.finance[category][monthIndex][field] = parseFloat(value) || 0;
        saveData();
        renderFinance(); // Re-render to update totals
    };


    // --- MONTHLY FINANCE DETAIL LOGIC ---
    let currentFinanceMonth = 'annual'; // 'annual' or 0-11

    // Initialize detailed data structure if missing
    if (!appData.financeDetails) {
        appData.financeDetails = {}; // { 0: { income: [], bills: [], ... } }
    }

    // Ensure Annual Data has 'debt' structure too (Migration)
    if (!appData.finance.debt) {
        appData.finance.debt = Array.from({ length: 12 }, () => ({ budget: 0, actual: 0 }));
    }

    window.switchFinanceTab = (tab) => {
        currentFinanceMonth = tab;

        // UI Tabs Update
        document.querySelectorAll('.finance-tab').forEach(btn => {
            btn.classList.remove('active');
            if (tab === 'annual' && btn.innerText.includes('ANUAL')) btn.classList.add('active');
            // Check month buttons index logic
            // (Assuming click maps to onclick with tab value)
        });

        // Highlight logic helper
        const allTabs = document.querySelectorAll('.finance-tab');
        if (tab === 'annual') {
            allTabs[0].classList.add('active'); // First one is Annual
        } else {
            // Find the button with index + 1 (Annual is 0 index in DOM list commonly if first child)
            // Just loop:
            allTabs.forEach(t => {
                if (t.getAttribute('onclick') && t.getAttribute('onclick').includes(`('${tab}')`)) t.classList.add('active');
            });
        }

        // View Switching
        const annualView = document.getElementById('finance-annual');
        const monthlyView = document.getElementById('finance-monthly');

        if (tab === 'annual') {
            annualView.style.display = 'block';
            monthlyView.style.display = 'none';
            renderFinance(); // Re-render annual view to reflect any changes from monthly
        } else {
            annualView.style.display = 'none';
            monthlyView.style.display = 'block';
            renderMonthlyView(parseInt(tab));
        }
    };

    function renderMonthlyView(monthIndex) {
        const titleEl = document.getElementById('monthly-title');
        if (titleEl) titleEl.innerText = `${months[monthIndex]} - Dashboard`;

        // Ensure data exists for this month
        if (!appData.financeDetails[monthIndex]) {
            appData.financeDetails[monthIndex] = {};
        }

        const data = appData.financeDetails[monthIndex];
        // Robustly ensure all arrays exist
        if (!Array.isArray(data.income)) data.income = [];
        if (!Array.isArray(data.bills)) data.bills = [];
        if (!Array.isArray(data.expenses)) data.expenses = [];
        if (!Array.isArray(data.savings)) data.savings = [];
        if (!Array.isArray(data.debt)) data.debt = [];

        // Save potentially fixed structure
        saveData();

        // Render Tables
        renderDetailTable('income', data.income, monthIndex);
        renderDetailTable('bills', data.bills, monthIndex);
        renderDetailTable('expenses', data.expenses, monthIndex);
        renderDetailTable('savings', data.savings, monthIndex);
        renderDetailTable('debt', data.debt, monthIndex); // New

        // Update Summary Cards
        calculateMonthlySummary(monthIndex);
    }

    function renderDetailTable(type, items, monthIndex) {
        const tbody = document.getElementById(`month-body-${type}`);
        if (!tbody) return;
        tbody.innerHTML = '';

        // Safety check
        if (!items || !Array.isArray(items)) return;

        items.forEach((item, index) => {
            const tr = document.createElement('tr');

            // 1. Checkbox (Bills, Expenses, Debt)
            if (type === 'bills' || type === 'expenses' || type === 'debt') {
                tr.innerHTML += `
                    <td><input type="checkbox" class="tracker-checkbox" ${item.paid ? 'checked' : ''} onchange="updateDetailItem(${monthIndex}, '${type}', ${index}, 'paid', this.checked)"></td>
                `;
            }

            // 2. Name
            tr.innerHTML += `
                <td><input type="text" value="${item.name || ''}" placeholder="Concepto" onchange="updateDetailItem(${monthIndex}, '${type}', ${index}, 'name', this.value)"></td>
            `;

            // 3. Budget
            tr.innerHTML += `
                <td>S/ <input type="number" value="${item.budget || ''}" placeholder="0.00" style="width: 70px;" onchange="updateDetailItem(${monthIndex}, '${type}', ${index}, 'budget', this.value)"></td>
            `;

            // 4. Actual
            tr.innerHTML += `
                <td>S/ <input type="number" value="${item.actual || ''}" placeholder="0.00" style="width: 70px;" onchange="updateDetailItem(${monthIndex}, '${type}', ${index}, 'actual', this.value)"></td>
            `;

            // 5. Tipo (All except Income maybe? Image shows Tipo for Bills, Expenses)
            // Lets add it for all except Income if not needed, but image implies details.
            if (type !== 'income') {
                tr.innerHTML += `
                    <td><input type="text" value="${item.category || ''}" placeholder="Tipo" style="width: 80px;" onchange="updateDetailItem(${monthIndex}, '${type}', ${index}, 'category', this.value)"></td>
                `;
            }

            // 6. Date (Bills, Debt)
            if (type === 'bills' || type === 'debt') {
                tr.innerHTML += `
                    <td><input type="date" value="${item.date || ''}" onchange="updateDetailItem(${monthIndex}, '${type}', ${index}, 'date', this.value)"></td>
                `;
            }

            // 7. Delete Action
            tr.innerHTML += `
                <td><button class="btn-row-action" onclick="deleteDetailItem(${monthIndex}, '${type}', ${index})">×</button></td>
            `;

            tbody.appendChild(tr);
        });
    }

    window.addMonthlyRow = (type) => {
        const monthIndex = parseInt(currentFinanceMonth); // Current visible month
        if (isNaN(monthIndex)) return;

        // Safety Ensure
        if (!appData.financeDetails[monthIndex]) appData.financeDetails[monthIndex] = {};
        if (!appData.financeDetails[monthIndex][type]) appData.financeDetails[monthIndex][type] = [];

        const newItem = { name: "", budget: 0, actual: 0 };
        if (type !== 'income') newItem.category = "";
        if (type === 'bills' || type === 'expenses' || type === 'debt') newItem.paid = false;
        if (type === 'bills' || type === 'debt') newItem.date = "";

        appData.financeDetails[monthIndex][type].push(newItem);
        saveData();
        renderMonthlyView(monthIndex);
    }

    window.updateDetailItem = (monthIndex, type, itemIndex, field, value) => {
        if (field === 'budget' || field === 'actual') value = parseFloat(value) || 0;

        // Safety check
        if (appData.financeDetails[monthIndex] && appData.financeDetails[monthIndex][type] && appData.financeDetails[monthIndex][type][itemIndex]) {
            appData.financeDetails[monthIndex][type][itemIndex][field] = value;
            saveData();
            calculateMonthlySummary(monthIndex);
        }
    }

    window.deleteDetailItem = (monthIndex, type, itemIndex) => {
        if (appData.financeDetails[monthIndex] && appData.financeDetails[monthIndex][type]) {
            appData.financeDetails[monthIndex][type].splice(itemIndex, 1);
            saveData();
            renderMonthlyView(monthIndex);
        }
    }

    function calculateMonthlySummary(monthIndex) {
        const data = appData.financeDetails[monthIndex];
        if (!data) return;

        // Helper to sum by field
        const sumByKey = (key, field) => {
            if (!data[key] || !Array.isArray(data[key])) return 0;
            return data[key].reduce((acc, item) => acc + (parseFloat(item[field]) || 0), 0);
        };

        const income = sumByKey('income', 'actual');
        const bills = sumByKey('bills', 'actual');       // Needs
        const expenses = sumByKey('expenses', 'actual'); // Wants
        const savings = sumByKey('savings', 'actual');   // Savings
        const debt = sumByKey('debt', 'actual');         // Debt

        const incomeBudget = sumByKey('income', 'budget');
        const billsBudget = sumByKey('bills', 'budget');
        const expensesBudget = sumByKey('expenses', 'budget');
        const savingsBudget = sumByKey('savings', 'budget');
        const debtBudget = sumByKey('debt', 'budget');

        const totalSpent = bills + expenses + debt;
        const balance = income - totalSpent - savings;

        // --- UPDATE TEXT STATS ---
        document.getElementById('monthly-title-display').innerText = months[monthIndex];

        const updateText = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.innerText = `S/ ${val.toFixed(2)}`;
        };

        updateText('month-total-income', income);
        updateText('month-total-spent', totalSpent);
        updateText('month-total-saved', savings);
        updateText('month-total-balance', balance);

        // --- UPDATE TABLE TOTALS ROW ---
        updateText('table-sum-budget-income', incomeBudget);
        updateText('table-sum-actual-income', income);

        updateText('table-sum-budget-bills', billsBudget);
        updateText('table-sum-actual-bills', bills);

        updateText('table-sum-budget-expenses', expensesBudget);
        updateText('table-sum-actual-expenses', expenses);

        updateText('table-sum-budget-savings', savingsBudget);
        updateText('table-sum-actual-savings', savings);

        updateText('table-sum-budget-debt', debtBudget);
        updateText('table-sum-actual-debt', debt);


        // --- 50/30/20 RULE CALCS ---
        const needsVal = bills + debt;
        const wantsVal = expenses;
        const savingsVal = savings;

        const totalTracked = needsVal + wantsVal + savingsVal;

        let pNeeds = 0, pWants = 0, pSavings = 0;

        if (totalTracked > 0) {
            pNeeds = (needsVal / totalTracked) * 100;
            pWants = (wantsVal / totalTracked) * 100;
            pSavings = (savingsVal / totalTracked) * 100;
        }

        // --- UPDATE DONUT CHART ---
        const donut = document.getElementById('chart-distribution');
        if (donut) {
            donut.style.setProperty('--p1', pNeeds);
            donut.style.setProperty('--p2', pWants);
            donut.style.setProperty('--p3', pSavings);
        }

        // Donut Center Total
        updateText('chart-total-center', totalTracked);

        // Chart Legend Values (simple number)
        const updateLeg = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.innerText = val.toFixed(2);
        }
        updateLeg('leg-val-neces', needsVal);
        updateLeg('leg-val-deseos', wantsVal);
        updateLeg('leg-val-ahorro', savingsVal);

        // Update 50/30/20 Summary
        document.getElementById('rule-50-val').innerText = `S/ ${needsVal.toFixed(2)} (${pNeeds.toFixed(0)}%)`;
        document.getElementById('rule-30-val').innerText = `S/ ${wantsVal.toFixed(2)} (${pWants.toFixed(0)}%)`;
        document.getElementById('rule-20-val').innerText = `S/ ${savingsVal.toFixed(2)} (${pSavings.toFixed(0)}%)`;


        // --- UPDATE BAR CHART ---
        const maxVal = Math.max(income, totalSpent) || 100;
        const hIncome = (income / maxVal) * 100;
        const hSpent = (totalSpent / maxVal) * 100;

        const barInc = document.getElementById('bar-income-height');
        const barSp = document.getElementById('bar-spent-height');

        if (barInc) barInc.style.height = `${hIncome}%`;
        if (barSp) barSp.style.height = `${hSpent}%`;

        // Bar Chart Value Labels
        const barIncVal = document.getElementById('bar-val-income');
        if (barIncVal) barIncVal.innerText = `S/ ${income.toFixed(0)}`;
        const barSpVal = document.getElementById('bar-val-spent');
        if (barSpVal) barSpVal.innerText = `S/ ${totalSpent.toFixed(0)}`;


        // --- UPDATE UPSTREAM ANNUAL DATA ---
        if (appData.finance.income && appData.finance.income[monthIndex]) appData.finance.income[monthIndex].actual = income;
        if (appData.finance.bills && appData.finance.bills[monthIndex]) appData.finance.bills[monthIndex].actual = bills;
        if (appData.finance.expenses && appData.finance.expenses[monthIndex]) appData.finance.expenses[monthIndex].actual = expenses;
        if (appData.finance.savings && appData.finance.savings[monthIndex]) appData.finance.savings[monthIndex].actual = savings;
        if (appData.finance.debt && appData.finance.debt[monthIndex]) appData.finance.debt[monthIndex].actual = debt;


        if (appData.finance.income && appData.finance.income[monthIndex]) appData.finance.income[monthIndex].budget = incomeBudget;
        if (appData.finance.bills && appData.finance.bills[monthIndex]) appData.finance.bills[monthIndex].budget = billsBudget;
        if (appData.finance.expenses && appData.finance.expenses[monthIndex]) appData.finance.expenses[monthIndex].budget = expensesBudget;
        if (appData.finance.savings && appData.finance.savings[monthIndex]) appData.finance.savings[monthIndex].budget = savingsBudget;
        if (appData.finance.debt && appData.finance.debt[monthIndex]) appData.finance.debt[monthIndex].budget = debtBudget;

        saveData();
    }


    window.promptAddMatrixItem = async (rowIndex, key) => {
        const labels = { objectives: 'Objetivos', daily: 'Diarios', weekly: 'Semanales', monthly: 'Mensuales' };
        const text = await customPrompt(`➕ Nuevo ${labels[key] || key}`, 'Escribe el nuevo item...');
        if (text) {
            appData.strategyMatrix[rowIndex][key].push(text);
            saveData();
            renderMatrix();
        }
    };

    window.deleteMatrixItem = (rowIndex, key, itemIndex) => {
        appData.strategyMatrix[rowIndex][key].splice(itemIndex, 1);
        saveData();
        renderMatrix();
    };


    window.resetData = async () => {
        const confirmed = await customConfirm('⚠️ Resetear Todo', '¿Estás seguro de que quieres borrar TODOS los datos y reiniciar la aplicación? Esta acción no se puede deshacer.', true);
        if (confirmed) {
            localStorage.clear();
            location.reload();
        }
    }

    // --- Events ---
    document.getElementById('prev-month').addEventListener('click', () => {
        currentMonth--;
        if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        renderTracker();
    });

    document.getElementById('next-month').addEventListener('click', () => {
        currentMonth++;
        if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        renderTracker();
    });

    // --- WORK / BUSINESS LOGIC ---

    // Ensure data structure exists
    if (!appData.workItems) {
        appData.workItems = [
            {
                unit: [{ text: "E-commerce de Ropa", completed: false }],
                objective: [
                    { text: "Facturar $5,000 USD en el primer mes", completed: false },
                    { text: "Conseguir 100 clientes recurrentes", completed: false },
                    { text: "Alcanzar ROAS de 3.0 en Meta Ads", completed: false }
                ],
                architecture: [
                    { text: "1. Sourcing de productos en Alibaba", completed: true },
                    { text: "2. Sesión de fotos profesional", completed: true },
                    { text: "3. Configurar campañas en Meta Ads", completed: false },
                    { text: "4. Sistema de logística y envíos", completed: false }
                ],
                priority: [{ text: "🔴 Alta - Genera ingresos inmediatos", completed: false }],
                resources: [
                    { text: "Shopify ($29/mes)", completed: false },
                    { text: "Meta Business Suite (gratis)", completed: false },
                    { text: "Proveedor local confirmado", completed: true },
                    { text: "Fotógrafo freelance ($150)", completed: false }
                ],
                risks: [
                    { text: "⚠️ Retraso en aduanas → Plan B: Stock local", completed: false },
                    { text: "⚠️ Competencia alta → Nicho específico (ropa deportiva)", completed: false }
                ],
                milestone: [
                    { text: "Día 15: Primera venta confirmada", completed: false },
                    { text: "Día 30: Revisión de ROAS y ajuste de pauta", completed: false }
                ]
            },
            {
                unit: [{ text: "Canal de YouTube", completed: false }],
                objective: [
                    { text: "Alcanzar 10,000 suscriptores en 6 meses", completed: false },
                    { text: "Monetizar con AdSense + sponsors", completed: false },
                    { text: "Crear comunidad activa", completed: false }
                ],
                architecture: [
                    { text: "1. Definir nicho y estilo de contenido", completed: true },
                    { text: "2. Crear calendario editorial (2 videos/semana)", completed: false },
                    { text: "3. Grabar batch de 8 videos", completed: false },
                    { text: "4. Optimizar SEO y thumbnails", completed: false },
                    { text: "5. Engagement en comentarios diario", completed: false }
                ],
                priority: [{ text: "🟡 Media - Crecimiento a largo plazo", completed: false }],
                resources: [
                    { text: "Cámara y micrófono ($400 ya comprado)", completed: true },
                    { text: "DaVinci Resolve (gratis)", completed: true },
                    { text: "TubeBuddy para SEO ($9/mes)", completed: false },
                    { text: "Canva Pro para thumbnails ($13/mes)", completed: false }
                ],
                risks: [
                    { text: "⚠️ Algoritmo cambia → Diversificar a Instagram Reels", completed: false },
                    { text: "⚠️ Burnout de creación → Grabar en batch mensual", completed: false }
                ],
                milestone: [
                    { text: "Mes 1: 500 suscriptores", completed: false },
                    { text: "Mes 3: 3,000 suscriptores", completed: false },
                    { text: "Mes 6: 10,000 suscriptores + monetización", completed: false }
                ]
            },
            {
                unit: [{ text: "Freelance de Diseño Gráfico", completed: false }],
                objective: [
                    { text: "3 clientes fijos mensuales ($500 c/u)", completed: false },
                    { text: "Portfolio con 15 casos de éxito", completed: false },
                    { text: "Sistema automatizado de cobro", completed: false }
                ],
                architecture: [
                    { text: "1. Perfil profesional en Upwork + Fiverr", completed: true },
                    { text: "2. Portfolio en Behance actualizado", completed: false },
                    { text: "3. Plantillas de propuestas", completed: false },
                    { text: "4. Sistema de contratos y facturación", completed: false }
                ],
                priority: [{ text: "🔴 Alta - Ingreso principal actual", completed: false }],
                resources: [
                    { text: "Adobe Creative Cloud ($54/mes)", completed: true },
                    { text: "Upwork Plus ($15/mes)", completed: false },
                    { text: "Notion para gestión de proyectos", completed: true }
                ],
                risks: [
                    { text: "⚠️ Cliente no paga → Contrato firmado + 50% adelanto", completed: false },
                    { text: "⚠️ Demasiados proyectos → Límite de 5 activos", completed: false }
                ],
                milestone: [
                    { text: "Semana 2: Primer cliente de Upwork", completed: false },
                    { text: "Mes 1: 3 reviews de 5 estrellas", completed: false },
                    { text: "Mes 2: Top Rated en Upwork", completed: false }
                ]
            }
        ];
    } else {
        // Migration: Ensure all fields are ARRAYS of objects
        appData.workItems.forEach(item => {
            ['unit', 'objective', 'architecture', 'priority', 'resources', 'risks', 'milestone'].forEach(field => {
                // If it's undefined, make it empty array
                if (!item[field]) {
                    item[field] = [{ text: "", completed: false }];
                }
                // If it's a single object (from previous version), wrap it
                // We check if it is NOT an array.
                else if (!Array.isArray(item[field])) {
                    item[field] = [item[field]];
                }
            });
            delete item.completed;
        });
    }

    function renderWorkTable() {
        const tbody = document.getElementById('body-work');
        if (!tbody) return;
        tbody.innerHTML = '';

        appData.workItems.forEach((row, rowIndex) => {
            const tr = document.createElement('tr');

            // Helper for Multi-Item Cell
            const createCell = (field, width = 'auto', isArea = false) => {
                let html = `<td style="vertical-align: top; ${isArea ? 'background: rgba(255,215,0,0.05);' : ''}">`;
                html += `<div style="display: flex; flex-direction: column; gap: 4px;">`;

                if (Array.isArray(row[field])) {
                    row[field].forEach((subItem, subIndex) => {
                        const isDone = subItem.completed;
                        const textStyle = `width: 100%; min-width: ${width}; background: transparent; border: none; color: ${isDone ? '#888' : (isArea ? 'var(--accent-gold)' : '#ddd')}; font-family: inherit; font-size: ${isArea ? '14px' : '13px'}; font-weight: ${isArea ? '700' : '400'}; text-transform: ${isArea ? 'uppercase' : 'none'}; resize: vertical; min-height: 28px; text-decoration: ${isDone ? 'line-through' : 'none'}; overflow: hidden; padding: 4px;`;

                        html += `
                            <div style="display: flex; gap: 6px; align-items: flex-start;">
                                ${!isArea ? `<input type="checkbox" class="tracker-checkbox" ${isDone ? 'checked' : ''} onchange="toggleWorkSubItem(${rowIndex}, '${field}', ${subIndex})" style="margin-top: 5px; flex-shrink: 0; width: 14px; height: 14px;">` : ''}
                                <textarea oninput="autoResize(this)" onchange="updateWorkSubItem(${rowIndex}, '${field}', ${subIndex}, this.value)" style="${textStyle}" rows="1">${subItem.text || ''}</textarea>
                                ${!isArea ? `<button onclick="deleteWorkSubItem(${rowIndex}, '${field}', ${subIndex})" style="background:none; border:none; color:#555; cursor:pointer; font-size:14px; padding:0 2px;">×</button>` : ''}
                            </div>
                         `;
                    });
                }

                html += `<button onclick="addWorkSubItem(${rowIndex}, '${field}')" style="background: none; border: 1px dashed #444; color: #888; font-size: 10px; padding: 2px 6px; border-radius: 4px; cursor: pointer; align-self: flex-start; margin-top: 4px;">+ Añadir ítem</button>`;

                html += `</div></td>`;
                return html;
            };

            tr.innerHTML = `
                ${createCell('area', '120px', true)}
                ${createCell('objectives', '200px')}
                ${createCell('dailyHabits', '180px')}
                ${createCell('weeklyHabits', '180px')}
                ${createCell('monthlyHabits', '180px')}
                <td style="vertical-align: top;"><button class="btn-row-action" onclick="deleteWorkItem(${rowIndex})">×</button></td>
            `;
            tbody.appendChild(tr);
        });

        // Auto-resize all textareas after rendering
        setTimeout(() => {
            tbody.querySelectorAll('textarea').forEach(textarea => autoResize(textarea));
        }, 0);
    }


    window.toggleWorkSubItem = (rowIndex, field, subIndex) => {
        if (appData.workItems[rowIndex] && appData.workItems[rowIndex][field] && appData.workItems[rowIndex][field][subIndex]) {
            appData.workItems[rowIndex][field][subIndex].completed = !appData.workItems[rowIndex][field][subIndex].completed;
            saveData();
            renderWorkTable();
        }
    };

    window.addWorkSubItem = (rowIndex, field) => {
        if (appData.workItems[rowIndex]) {
            if (!appData.workItems[rowIndex][field]) appData.workItems[rowIndex][field] = [];
            appData.workItems[rowIndex][field].push({ text: "", completed: false });
            saveData();
            renderWorkTable();
        }
    };

    window.deleteWorkSubItem = (rowIndex, field, subIndex) => {
        if (appData.workItems[rowIndex] && appData.workItems[rowIndex][field]) {
            appData.workItems[rowIndex][field].splice(subIndex, 1);
            saveData();
            renderWorkTable();
        }
    };

    // ========================================
    // WORK TABLE - Matrix Structure (like Goals)
    // ========================================

    window.addWorkRow = () => {
        const emptyArr = () => [{ text: "", completed: false }];
        appData.workItems.push({
            area: emptyArr(),
            objectives: emptyArr(),
            dailyHabits: emptyArr(),
            weeklyHabits: emptyArr(),
            monthlyHabits: emptyArr()
        });
        saveData();
        renderWorkTable();
    };

    window.deleteWorkItem = (index) => {
        appData.workItems.splice(index, 1);
        saveData();
        renderWorkTable();
    };

    // (Legacy Goals Logic Removed)

    // --- GOALS LOGIC (Clone of Work Logic - Multi Item) ---

    // Ensure data structure exists
    if (!appData.goalsItems) {
        appData.goalsItems = [
            {
                goal: [{ text: "Leer 12 libros este año", completed: false }],
                steps: [{ text: "1 libro al mes > 30 mins lectura diaria", completed: false }],
                deadline: [{ text: "31 Dic 2026", completed: false }],
                motivation: [{ text: "Mejorar vocabulario y cultura.", completed: false }],
                obstacles: [{ text: "Redes sociales / Pereza", completed: false }],
                resources: [{ text: "Kindle, Biblioteca", completed: false }],
                milestone: [{ text: "1 Libro terminado", completed: false }]
            }
        ];
    } else {
        // Migration: Ensure all fields are ARRAYS of objects
        appData.goalsItems.forEach(item => {
            ['goal', 'steps', 'deadline', 'motivation', 'obstacles', 'resources', 'milestone'].forEach(field => {
                if (!item[field]) {
                    item[field] = [{ text: "", completed: false }];
                }
                else if (!Array.isArray(item[field])) {
                    item[field] = [item[field]];
                }
            });
        });
    }

    function renderGoalsTable() {
        const tbody = document.getElementById('body-goals');
        if (!tbody) return;
        tbody.innerHTML = '';

        appData.goalsItems.forEach((row, rowIndex) => {
            const tr = document.createElement('tr');

            // Helper for Multi-Item Cell
            const createCell = (field, width = 'auto') => {
                let html = `<td style="vertical-align: top;">`;
                html += `<div style="display: flex; flex-direction: column; gap: 4px;">`;

                if (Array.isArray(row[field])) {
                    row[field].forEach((subItem, subIndex) => {
                        const isDone = subItem.completed;
                        const textStyle = `width: 100%; min-width: ${width}; background: transparent; border: none; color: ${isDone ? '#888' : '#ddd'}; font-family: inherit; font-size: 13px; resize: vertical; min-height: 28px; text-decoration: ${isDone ? 'line-through' : 'none'}; overflow: hidden;`;

                        html += `
                            <div style="display: flex; gap: 6px; align-items: flex-start;">
                                <input type="checkbox" class="tracker-checkbox" ${isDone ? 'checked' : ''} onchange="toggleGoalSubItem(${rowIndex}, '${field}', ${subIndex})" style="margin-top: 5px; flex-shrink: 0; width: 14px; height: 14px;">
                                <textarea oninput="autoResize(this)" onchange="updateGoalSubItem(${rowIndex}, '${field}', ${subIndex}, this.value)" style="${textStyle}" rows="1">${subItem.text || ''}</textarea>
                                 <button onclick="deleteGoalSubItem(${rowIndex}, '${field}', ${subIndex})" style="background:none; border:none; color:#555; cursor:pointer; font-size:14px; padding:0 2px;">×</button>
                            </div>
                         `;
                    });
                }

                html += `<button onclick="addGoalSubItem(${rowIndex}, '${field}')" style="background: none; border: 1px dashed #444; color: #888; font-size: 10px; padding: 2px 6px; border-radius: 4px; cursor: pointer; align-self: flex-start; margin-top: 4px;">+ info</button>`;

                html += `</div></td>`;
                return html;
            };

            tr.innerHTML = `
                ${createCell('goal', '140px')}
                ${createCell('steps', '160px')}
                ${createCell('deadline', '100px')}
                ${createCell('motivation', '140px')}
                ${createCell('obstacles', '140px')}
                ${createCell('resources', '120px')}
                ${createCell('milestone', '100px')}
                <td style="vertical-align: top;"><button class="btn-row-action" onclick="deleteGoalItem(${rowIndex})">×</button></td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Helper functions for new structure
    window.updateUnitName = (unitIndex, value) => {
        if (appData.workItems[unitIndex]) {
            appData.workItems[unitIndex].unitName = value;
            saveData();
        }
    };

    window.updateWorkProjectSubItem = (unitIndex, projectIndex, field, subIndex, value) => {
        if (appData.workItems[unitIndex]?.projects[projectIndex]?.[field]?.[subIndex]) {
            appData.workItems[unitIndex].projects[projectIndex][field][subIndex].text = value;
            saveData();
        }
    };

    window.toggleWorkProjectSubItem = (unitIndex, projectIndex, field, subIndex) => {
        if (appData.workItems[unitIndex]?.projects[projectIndex]?.[field]?.[subIndex]) {
            appData.workItems[unitIndex].projects[projectIndex][field][subIndex].completed =
                !appData.workItems[unitIndex].projects[projectIndex][field][subIndex].completed;
            saveData();
            renderWorkTable();
        }
    };

    window.addWorkProjectSubItem = (unitIndex, projectIndex, field) => {
        if (appData.workItems[unitIndex]?.projects[projectIndex]?.[field]) {
            appData.workItems[unitIndex].projects[projectIndex][field].push({ text: "", completed: false });
            saveData();
            renderWorkTable();
        }
    };

    window.deleteWorkProjectSubItem = (unitIndex, projectIndex, field, subIndex) => {
        if (appData.workItems[unitIndex]?.projects[projectIndex]?.[field]) {
            appData.workItems[unitIndex].projects[projectIndex][field].splice(subIndex, 1);
            saveData();
            renderWorkTable();
        }
    };

    // Keep old functions for backward compatibility
    window.updateWorkSubItem = (rowIndex, field, subIndex, value) => {
        if (appData.workItems[rowIndex]?.[field]?.[subIndex]) {
            appData.workItems[rowIndex][field][subIndex].text = value; // Corrected from appData.goalsItems
            saveData();
        }
    };

    // New Sub-Item Logic for Goals
    window.updateGoalSubItem = (rowIndex, field, subIndex, value) => {
        if (appData.goalsItems[rowIndex] && appData.goalsItems[rowIndex][field] && appData.goalsItems[rowIndex][field][subIndex]) {
            appData.goalsItems[rowIndex][field][subIndex].text = value;
            saveData();
        }
    };

    window.toggleGoalSubItem = (rowIndex, field, subIndex) => {
        if (appData.goalsItems[rowIndex] && appData.goalsItems[rowIndex][field] && appData.goalsItems[rowIndex][field][subIndex]) {
            appData.goalsItems[rowIndex][field][subIndex].completed = !appData.goalsItems[rowIndex][field][subIndex].completed;
            saveData();
            renderGoalsTable();
        }
    };

    window.addGoalSubItem = (rowIndex, field) => {
        if (appData.goalsItems[rowIndex]) {
            if (!appData.goalsItems[rowIndex][field]) appData.goalsItems[rowIndex][field] = [];
            appData.goalsItems[rowIndex][field].push({ text: "", completed: false });
            saveData();
            renderGoalsTable();
        }
    };

    window.deleteGoalSubItem = (rowIndex, field, subIndex) => {
        if (appData.goalsItems[rowIndex] && appData.goalsItems[rowIndex][field]) {
            appData.goalsItems[rowIndex][field].splice(subIndex, 1);
            saveData();
            renderGoalsTable();
        }
    };

    window.addGoalRow = () => {
        const emptyArr = () => [{ text: "", completed: false }];
        appData.goalsItems.push({
            goal: emptyArr(), steps: emptyArr(), deadline: emptyArr(),
            motivation: emptyArr(), obstacles: emptyArr(), resources: emptyArr(), milestone: emptyArr()
        });
        saveData();
        renderGoalsTable();
    };

    window.deleteGoalItem = (index) => {
        appData.goalsItems.splice(index, 1);
        saveData();
        renderGoalsTable();
    };

    // ===== EVENT CALENDAR LOGIC =====

    // Initialize events data
    if (!appData.events) {
        appData.events = [];
    }

    let calendarMonth = currentMonth;
    let calendarYear = currentYear;

    // Category color defaults
    const categoryColors = {
        meeting: '#3b82f6',
        birthday: '#ec4899',
        important: '#ef4444',
        reminder: '#f59e0b',
        custom: '#8b5cf6'
    };

    // 20 Color Palette
    const colorPalette = [
        '#ef4444', // Red
        '#f97316', // Orange
        '#f59e0b', // Amber
        '#eab308', // Yellow
        '#84cc16', // Lime
        '#22c55e', // Green
        '#10b981', // Emerald
        '#14b8a6', // Teal
        '#06b6d4', // Cyan
        '#0ea5e9', // Sky
        '#3b82f6', // Blue
        '#6366f1', // Indigo
        '#8b5cf6', // Violet
        '#a855f7', // Purple
        '#d946ef', // Fuchsia
        '#ec4899', // Pink
        '#f43f5e', // Rose
        '#64748b', // Slate
        '#78716c', // Stone
        '#a8a29e'  // Gray
    ];

    let selectedColor = categoryColors.meeting;

    // Render color swatches
    function renderColorSwatches() {
        const container = document.getElementById('color-swatches');
        if (!container) return;

        container.innerHTML = '';
        colorPalette.forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            swatch.style.background = color;
            swatch.title = color;

            if (color === selectedColor) {
                swatch.classList.add('selected');
            }

            swatch.onclick = () => {
                selectedColor = color;
                document.getElementById('event-color').value = color;
                renderColorSwatches();
            };

            container.appendChild(swatch);
        });
    }

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }

    // Render Calendar Grid
    function renderCalendar() {
        const grid = document.getElementById('calendar-grid');
        if (!grid) return;

        grid.innerHTML = '';

        // Day headers
        const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        dayNames.forEach(day => {
            const header = document.createElement('div');
            header.className = 'calendar-day-header';
            header.textContent = day;
            grid.appendChild(header);
        });

        // Get first day of month and total days
        const firstDay = new Date(calendarYear, calendarMonth, 1);
        const lastDay = new Date(calendarYear, calendarMonth + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        // Previous month days
        const prevMonthLastDay = new Date(calendarYear, calendarMonth, 0).getDate();
        for (let i = startingDayOfWeek - 1; i >= 0; i--) {
            const day = prevMonthLastDay - i;
            const dayEl = createDayElement(day, calendarMonth - 1, calendarYear, true);
            grid.appendChild(dayEl);
        }

        // Current month days
        for (let day = 1; day <= daysInMonth; day++) {
            const dayEl = createDayElement(day, calendarMonth, calendarYear, false);
            grid.appendChild(dayEl);
        }

        // Next month days to fill grid
        const totalCells = grid.children.length - 7; // minus headers
        const remainingCells = 42 - totalCells; // 6 rows * 7 days
        for (let day = 1; day <= remainingCells; day++) {
            const dayEl = createDayElement(day, calendarMonth + 1, calendarYear, true);
            grid.appendChild(dayEl);
        }

        // Update month display
        const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        document.getElementById('calendar-month-display').textContent =
            `${monthNames[calendarMonth]} ${calendarYear}`;

        renderUpcomingEvents();
    }

    function createDayElement(day, month, year, isOtherMonth) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day';
        if (isOtherMonth) dayEl.classList.add('other-month');

        // Check if today
        const today = new Date();
        if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            dayEl.classList.add('today');
        }

        // Day number
        const numberEl = document.createElement('div');
        numberEl.className = 'calendar-day-number';
        numberEl.textContent = day;
        dayEl.appendChild(numberEl);

        // Events for this day
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayEvents = appData.events.filter(e => e.date === dateStr);

        if (dayEvents.length > 0) {
            const eventsContainer = document.createElement('div');
            eventsContainer.className = 'calendar-events';

            dayEvents.slice(0, 3).forEach(event => {
                const badge = document.createElement('div');
                badge.className = 'calendar-event-badge';
                badge.style.background = event.color;
                badge.textContent = event.title;
                badge.onclick = (e) => {
                    e.stopPropagation();
                    editEvent(event.id);
                };
                eventsContainer.appendChild(badge);
            });

            if (dayEvents.length > 3) {
                const more = document.createElement('div');
                more.className = 'calendar-event-badge';
                more.style.background = '#666';
                more.textContent = `+${dayEvents.length - 3} más`;
                eventsContainer.appendChild(more);
            }

            dayEl.appendChild(eventsContainer);
        }

        // Click to add event
        dayEl.onclick = () => {
            if (!isOtherMonth) {
                openEventModal(dateStr);
            }
        };

        return dayEl;
    }

    function renderUpcomingEvents() {
        const list = document.getElementById('upcoming-events-list');
        if (!list) return;

        const now = new Date();
        const upcoming = appData.events
            .filter(e => new Date(e.date + 'T' + (e.time || '00:00')) >= now)
            .sort((a, b) => {
                const dateA = new Date(a.date + 'T' + (a.time || '00:00'));
                const dateB = new Date(b.date + 'T' + (b.time || '00:00'));
                return dateA - dateB;
            })
            .slice(0, 5);

        if (upcoming.length === 0) {
            list.innerHTML = '<p style="color: var(--text-secondary); font-size: 14px;">No hay eventos próximos</p>';
            return;
        }

        list.innerHTML = '';
        upcoming.forEach(event => {
            const item = document.createElement('div');
            item.className = 'upcoming-event-item';
            item.style.borderLeftColor = event.color;
            item.onclick = () => editEvent(event.id);

            const title = document.createElement('div');
            title.className = 'upcoming-event-title';
            title.textContent = event.title;

            const time = document.createElement('div');
            time.className = 'upcoming-event-time';
            const eventDate = new Date(event.date + 'T' + (event.time || '00:00'));
            time.textContent = eventDate.toLocaleDateString('es-ES', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: event.time ? '2-digit' : undefined,
                minute: event.time ? '2-digit' : undefined
            });

            item.appendChild(title);
            item.appendChild(time);

            if (event.description) {
                const desc = document.createElement('div');
                desc.className = 'upcoming-event-description';
                desc.textContent = event.description;
                item.appendChild(desc);
            }

            list.appendChild(item);
        });
    }

    // Modal functions
    window.openEventModal = (dateStr = null) => {
        const modal = document.getElementById('event-modal');
        const deleteBtn = document.getElementById('delete-event-btn');
        document.getElementById('event-modal-title').textContent = 'Nuevo Evento';
        document.getElementById('event-id').value = '';
        document.getElementById('event-title').value = '';
        document.getElementById('event-date').value = dateStr || new Date().toISOString().split('T')[0];
        document.getElementById('event-time').value = '';
        document.getElementById('event-category').value = 'meeting';
        selectedColor = categoryColors.meeting;
        document.getElementById('event-color').value = selectedColor;
        document.getElementById('event-reminder').value = '30';
        document.getElementById('event-description').value = '';
        if (deleteBtn) deleteBtn.style.display = 'none';
        renderColorSwatches();
        modal.style.display = 'flex';
    };

    window.closeEventModal = () => {
        document.getElementById('event-modal').style.display = 'none';
    };

    window.editEvent = (eventId) => {
        const event = appData.events.find(e => e.id === eventId);
        if (!event) return;

        const deleteBtn = document.getElementById('delete-event-btn');
        document.getElementById('event-modal-title').textContent = 'Editar Evento';
        document.getElementById('event-id').value = event.id;
        document.getElementById('event-title').value = event.title;
        document.getElementById('event-date').value = event.date;
        document.getElementById('event-time').value = event.time || '';
        document.getElementById('event-category').value = event.category;
        selectedColor = event.color;
        document.getElementById('event-color').value = event.color;
        document.getElementById('event-reminder').value = event.reminderMinutes;
        document.getElementById('event-description').value = event.description || '';
        if (deleteBtn) deleteBtn.style.display = 'block';
        renderColorSwatches();
        document.getElementById('event-modal').style.display = 'flex';
    };

    window.saveEvent = () => {
        const id = document.getElementById('event-id').value;
        const title = document.getElementById('event-title').value.trim();
        const date = document.getElementById('event-date').value;
        const time = document.getElementById('event-time').value;
        const category = document.getElementById('event-category').value;
        const color = document.getElementById('event-color').value;
        const reminderMinutes = parseInt(document.getElementById('event-reminder').value);
        const description = document.getElementById('event-description').value.trim();

        if (!title || !date) {
            customAlert('⚠️ Campos requeridos', 'Por favor completa el título y la fecha.');
            return;
        }

        const eventData = {
            id: id || Date.now().toString(),
            title,
            date,
            time,
            category,
            color,
            reminderMinutes,
            description,
            notified: false
        };

        if (id) {
            const index = appData.events.findIndex(e => e.id === id);
            appData.events[index] = eventData;
        } else {
            appData.events.push(eventData);
        }

        saveData();
        renderCalendar();
        closeEventModal();
    };

    window.deleteEvent = async (eventId) => {
        const confirmed = await customConfirm('🗑️ Eliminar Evento', '¿Eliminar este evento?', true);
        if (confirmed) {
            appData.events = appData.events.filter(e => e.id !== eventId);
            saveData();
            renderCalendar();
            closeEventModal();
        }
    };

    // Calendar navigation
    window.prevCalendarMonth = () => {
        calendarMonth--;
        if (calendarMonth < 0) {
            calendarMonth = 11;
            calendarYear--;
        }
        renderCalendar();
    };

    window.nextCalendarMonth = () => {
        calendarMonth++;
        if (calendarMonth > 11) {
            calendarMonth = 0;
            calendarYear++;
        }
        renderCalendar();
    };

    window.goToToday = () => {
        const today = new Date();
        calendarMonth = today.getMonth();
        calendarYear = today.getFullYear();
        renderCalendar();
    };

    // Update color preview when color changes
    document.addEventListener('DOMContentLoaded', () => {
        const colorInput = document.getElementById('event-color');
        const categorySelect = document.getElementById('event-category');

        // Custom color picker
        if (colorInput) {
            colorInput.addEventListener('input', (e) => {
                selectedColor = e.target.value;
                renderColorSwatches();
            });
        }

        // Category change updates color
        if (categorySelect && colorInput) {
            categorySelect.addEventListener('change', (e) => {
                selectedColor = categoryColors[e.target.value];
                colorInput.value = selectedColor;
                renderColorSwatches();
            });
        }
    });

    // Notification checker
    function checkNotifications() {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;

        const now = new Date();

        appData.events.forEach(event => {
            if (event.notified || event.reminderMinutes === 0) return;

            const eventDateTime = new Date(event.date + 'T' + (event.time || '00:00'));
            const reminderTime = new Date(eventDateTime.getTime() - event.reminderMinutes * 60000);

            if (now >= reminderTime && now < eventDateTime) {
                // Send notification
                new Notification('🔔 Recordatorio: ' + event.title, {
                    body: `${event.description || ''}\n${eventDateTime.toLocaleString('es-ES')}`,
                    icon: '📅',
                    tag: event.id
                });

                event.notified = true;
                saveData();
            }
        });
    }

    // Check notifications every minute
    setInterval(checkNotifications, 60000);
    checkNotifications(); // Check immediately

    // Keyboard support for modal (Material Design pattern)
    document.addEventListener('keydown', (e) => {
        const modal = document.getElementById('event-modal');
        if (modal && modal.style.display === 'flex' && e.key === 'Escape') {
            closeEventModal();
        }
    });

    // --- Init ---
    renderTracker();
    renderMatrix();
    renderFinance();
    renderWorkTable();
    renderGoals();

    // Initialize Advanced Features
    updateProgressUI();
    updateAchievementsDisplay();
    updateProductivityInsights();
    drawTrendChart();
    updateAdvancedStats();
    checkAchievements();

    lucide.createIcons();
});

// ========================================
// ADVANCED STATISTICS UPDATE
// ========================================

function updateAdvancedStats() {
    const stats = calculateAdvancedStats();

    // Update month comparison
    const prevBar = document.getElementById('prev-month-bar');
    const currentBar = document.getElementById('current-month-bar');
    const prevValue = document.getElementById('prev-month-value');
    const currentValue = document.getElementById('current-month-value');

    if (prevBar && currentBar) {
        prevBar.style.width = `${stats.monthComparison.previous}%`;
        currentBar.style.width = `${stats.monthComparison.current}%`;
        prevValue.textContent = `${stats.monthComparison.previous}%`;
        currentValue.textContent = `${stats.monthComparison.current}%`;
    }

    // Update mini stats
    const mostConsistent = document.getElementById('most-consistent');
    const leastConsistent = document.getElementById('least-consistent');
    const bestDay = document.getElementById('best-day');

    if (mostConsistent && stats.mostConsistent) {
        mostConsistent.textContent = stats.mostConsistent.name;
    }

    if (leastConsistent && stats.leastConsistent) {
        leastConsistent.textContent = stats.leastConsistent.name;
    }

    if (bestDay && stats.bestDay) {
        bestDay.textContent = stats.bestDay.name;
    }
}

// ========================================
// ENHANCED HABIT COMPLETION WITH XP
// ========================================

// Override the existing toggleHabit function to add XP rewards
const originalToggleHabit = window.toggleHabit;
window.toggleHabit = function (habitId, dateStr) {
    const habits = JSON.parse(localStorage.getItem('habits') || '[]');
    const habit = habits.find(h => h.id === habitId);

    if (habit) {
        const wasCompleted = habit.completedDates && habit.completedDates.includes(dateStr);

        // Call original function
        if (originalToggleHabit) {
            originalToggleHabit(habitId, dateStr);
        }

        // If newly completed, add XP
        if (!wasCompleted) {
            addXP(5, 'Hábito completado');
            checkAchievements();
            updateProgressUI();
            updateAdvancedStats();
            updateProductivityInsights();
        }
    }
};

// ========================================
// CALENDAR VIEW FUNCTIONALITY
// ========================================

let currentCalendarDate = new Date();

function renderCalendar() {
    generateCalendarGrid();
    updateCalendarStats();
    setupCalendarNavigation();
}

function setupCalendarNavigation() {
    const prevBtn = document.getElementById('prev-month');
    const nextBtn = document.getElementById('next-month');

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
            generateCalendarGrid();
            updateCalendarStats();
            setTimeout(() => lucide.createIcons(), 50);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
            generateCalendarGrid();
            updateCalendarStats();
            setTimeout(() => lucide.createIcons(), 50);
        });
    }
}

function generateCalendarGrid() {
    const grid = document.getElementById('calendar-grid');
    const monthYearDisplay = document.getElementById('current-month-year');

    if (!grid || !monthYearDisplay) return;

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    // Update month/year display
    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    monthYearDisplay.textContent = `${monthNames[month]} ${year}`;

    // Clear grid
    grid.innerHTML = '';

    // Get first day of month and total days
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const today = new Date();
    const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year;

    // Add previous month's trailing days
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        const dayEl = createCalendarDay(day, month - 1, year, true);
        grid.appendChild(dayEl);
    }

    // Add current month's days
    for (let day = 1; day <= daysInMonth; day++) {
        const isToday = isCurrentMonth && day === today.getDate();
        const dayEl = createCalendarDay(day, month, year, false, isToday);
        grid.appendChild(dayEl);
    }

    // Add next month's leading days to fill grid
    const totalCells = grid.children.length;
    const remainingCells = 42 - totalCells; // 6 weeks * 7 days
    for (let day = 1; day <= remainingCells; day++) {
        const dayEl = createCalendarDay(day, month + 1, year, true);
        grid.appendChild(dayEl);
    }
}

function createCalendarDay(day, month, year, isOtherMonth = false, isToday = false) {
    const dayEl = document.createElement('div');
    dayEl.className = 'calendar-day';

    if (isOtherMonth) {
        dayEl.classList.add('other-month');
    }

    if (isToday) {
        dayEl.classList.add('today');
    }

    // Calculate completion percentage for this day
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const completion = calculateDayCompletion(dateStr);
    const level = getHeatmapLevel(completion);

    dayEl.setAttribute('data-level', level);
    dayEl.setAttribute('data-date', dateStr);
    dayEl.setAttribute('data-completion', completion);

    // Day number
    const dayNumber = document.createElement('div');
    dayNumber.className = 'day-number';
    dayNumber.textContent = day;
    dayEl.appendChild(dayNumber);

    // Completion percentage (only for current month)
    if (!isOtherMonth && completion > 0) {
        const completionEl = document.createElement('div');
        completionEl.className = 'day-completion';
        completionEl.textContent = `${completion}%`;
        dayEl.appendChild(completionEl);
    }

    // Add tooltip on hover
    dayEl.addEventListener('mouseenter', (e) => showCalendarTooltip(e, dateStr, completion));
    dayEl.addEventListener('mouseleave', hideCalendarTooltip);

    return dayEl;
}

function calculateDayCompletion(dateStr) {
    const habits = JSON.parse(localStorage.getItem('habits') || '[]');

    if (habits.length === 0) return 0;

    let completed = 0;
    habits.forEach(habit => {
        if (habit.completedDates && habit.completedDates.includes(dateStr)) {
            completed++;
        }
    });

    return Math.round((completed / habits.length) * 100);
}

function getHeatmapLevel(completion) {
    if (completion === 0) return 0;
    if (completion <= 20) return 1;
    if (completion <= 40) return 2;
    if (completion <= 60) return 3;
    if (completion <= 80) return 4;
    return 5;
}

function showCalendarTooltip(event, dateStr, completion) {
    const tooltip = document.getElementById('calendar-tooltip');
    if (!tooltip) return;

    const habits = JSON.parse(localStorage.getItem('habits') || '[]');
    const completedCount = habits.filter(h => h.completedDates && h.completedDates.includes(dateStr)).length;

    // Format date
    const date = new Date(dateStr + 'T00:00:00');
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const formattedDate = date.toLocaleDateString('es-ES', options);

    tooltip.querySelector('.tooltip-date').textContent = formattedDate;
    tooltip.querySelector('.tooltip-habits').textContent = `${completedCount} de ${habits.length} hábitos completados`;
    tooltip.querySelector('.tooltip-completion').textContent = `${completion}% de completitud`;

    // Position tooltip
    tooltip.style.display = 'block';
    tooltip.style.left = event.pageX + 15 + 'px';
    tooltip.style.top = event.pageY + 15 + 'px';
}

function hideCalendarTooltip() {
    const tooltip = document.getElementById('calendar-tooltip');
    if (tooltip) {
        tooltip.style.display = 'none';
    }
}

function updateCalendarStats() {
    const habits = JSON.parse(localStorage.getItem('habits') || '[]');

    // Calculate current streak
    const currentStreak = calculateCurrentStreak(habits);
    document.getElementById('cal-current-streak').textContent = `${currentStreak} días`;

    // Calculate best streak
    const bestStreak = calculateBestStreak(habits);
    document.getElementById('cal-best-streak').textContent = `${bestStreak} días`;

    // Calculate monthly average
    const monthlyAvg = calculateMonthlyAverage();
    document.getElementById('cal-month-avg').textContent = `${monthlyAvg}%`;

    // Calculate perfect days
    const perfectDays = calculatePerfectDays();
    document.getElementById('cal-perfect-days').textContent = perfectDays;
}

function calculateCurrentStreak(habits) {
    if (habits.length === 0) return 0;

    let streak = 0;
    const today = new Date();

    for (let i = 0; i < 365; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = checkDate.toISOString().split('T')[0];

        const completedCount = habits.filter(h =>
            h.completedDates && h.completedDates.includes(dateStr)
        ).length;

        const completion = habits.length > 0 ? (completedCount / habits.length) * 100 : 0;

        if (completion >= 50) { // At least 50% of habits completed
            streak++;
        } else {
            break;
        }
    }

    return streak;
}

function calculateBestStreak(habits) {
    if (habits.length === 0) return 0;

    let bestStreak = 0;
    let currentStreak = 0;
    const today = new Date();

    for (let i = 365; i >= 0; i--) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = checkDate.toISOString().split('T')[0];

        const completedCount = habits.filter(h =>
            h.completedDates && h.completedDates.includes(dateStr)
        ).length;

        const completion = habits.length > 0 ? (completedCount / habits.length) * 100 : 0;

        if (completion >= 50) {
            currentStreak++;
            bestStreak = Math.max(bestStreak, currentStreak);
        } else {
            currentStreak = 0;
        }
    }

    return bestStreak;
}

function calculateMonthlyAverage() {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let totalCompletion = 0;
    let daysWithData = 0;

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const completion = calculateDayCompletion(dateStr);

        if (completion > 0) {
            totalCompletion += completion;
            daysWithData++;
        }
    }

    return daysWithData > 0 ? Math.round(totalCompletion / daysWithData) : 0;
}

function calculatePerfectDays() {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let perfectDays = 0;

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const completion = calculateDayCompletion(dateStr);

        if (completion === 100) {
            perfectDays++;
        }
    }

    return perfectDays;
}
