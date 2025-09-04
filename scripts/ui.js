// Функции для работы с пользовательским интерфейсом

// Показ уведомления
function showToast(message, isSuccess = true) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    toast.textContent = message;
    toast.style.background = isSuccess ? 'var(--accent)' : 'var(--warning)';
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Обновление статистики
function updateStats() {
    const modalNotesCount = document.getElementById('modalNotesCount');
    const modalDeletedCount = document.getElementById('modalDeletedCount');
    const modalErrorsCount = document.getElementById('modalErrorsCount');
    const modalTotalCount = document.getElementById('modalTotalCount');
    
    if (modalNotesCount) modalNotesCount.textContent = stats.notesAdded;
    if (modalDeletedCount) modalDeletedCount.textContent = stats.rowsDeleted;
    if (modalErrorsCount) modalErrorsCount.textContent = stats.errorsCount;
    if (modalTotalCount) modalTotalCount.textContent = stats.totalProcessed;
    
    // Сохраняем статистику в Firebase
    if (currentSessionId) {
        db.saveToFirebase('stats', stats);
    }
}

// Обновление состояний пустых таблиц
function updateEmptyStates() {
    const emptyMain = document.getElementById('emptyMain');
    const emptyErrors = document.getElementById('emptyErrors');
    
    if (emptyMain) emptyMain.style.display = mainData.length > 0 ? 'none' : 'block';
    if (emptyErrors) emptyErrors.style.display = errorsData.length > 0 ? 'none' : 'block';
}

// Функция рендеринга основной таблицы
function renderMainTable() {
    const mainTableBody = document.getElementById('mainTableBody');
    if (!mainTableBody) return;
    
    mainTableBody.innerHTML = '';
    
    mainData.forEach((item, index) => {
        const row = document.createElement('tr');
        row.dataset.index = index;
        
        row.innerHTML = `
            <td>${item.admin}</td>
            <td>${item.reporter}</td>
            <td>${item.question}</td>
            <td>${item.answer}</td>
            <td class="note-input">
                <input type="text" data-index="${index}" value="${item.note}" placeholder="Добавьте примечание...">
            </td>
            <td>
                <button class="delete-btn delete-row" data-index="${index}">❌ Удалить</button>
            </td>
        `;
        
        mainTableBody.appendChild(row);
    });
    
    // Добавляем обработчики для полей ввода примечаний
    document.querySelectorAll('#mainTableBody input').forEach(input => {
        input.addEventListener('change', function() {
            const index = parseInt(this.dataset.index);
            const noteText = this.value.trim();
            
            // Обновляем данные
            if (index >= 0 && index < mainData.length) {
                mainData[index].note = noteText;
                
                // Сохраняем в Firebase
                if (currentSessionId) {
                    db.saveToFirebase('mainData', mainData);
                    db.updateTimestamp();
                }
                
                if (noteText) {
                    // Увеличиваем счетчик примечаний
                    stats.notesAdded++;
                    updateStats();
                    
                    // Автоматически перемещаем в ошибки при добавлении примечания
                    moveToErrors(index);
                }
            }
        });
    });
    
    // Добавляем обработчики для кнопок удаления
    document.querySelectorAll('.delete-row').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            
            // Увеличиваем счетчик удаленных строк
            stats.rowsDeleted++;
            updateStats();
            
            // Удаляем строку
            deleteRow(index);
        });
    });
}

// Функция рендеринга таблицы ошибок
function renderErrorsTable() {
    const errorsTableBody = document.getElementById('errorsTableBody');
    if (!errorsTableBody) return;
    
    errorsTableBody.innerHTML = '';
    
    errorsData.forEach((error, index) => {
        const row = document.createElement('tr');
        row.dataset.index = index;
        
        row.innerHTML = `
            <td>${error.report}</td>
            <td>${error.note}</td>
            <td>
                <button class="restore-from-errors" data-index="${index}">↩️ Восстановить</button>
                <button class="delete-btn delete-error" data-index="${index}">❌ Удалить</button>
            </td>
        `;
        
        errorsTableBody.appendChild(row);
    });
    
    // Добавляем обработчики для кнопок восстановления
    document.querySelectorAll('.restore-from-errors').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            restoreFromErrors(index);
        });
    });
    
    // Добавляем обработчики для кнопок удаления
    document.querySelectorAll('.delete-error').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            
            // Увеличиваем счетчик удаленных строк
            stats.rowsDeleted++;
            updateStats();
            
            // Удаляем ошибку
            deleteError(index);
        });
    });
}

// Рендеринг ключевых слов
function renderKeywords() {
    const keywordList = document.getElementById('keywordList');
    if (!keywordList) return;
    
    keywordList.innerHTML = '';
    
    if (keywords.length === 0) {
        keywordList.innerHTML = '<p class="empty-message">Нет добавленных ключевых слов</p>';
        return;
    }
    
    keywords.forEach((keyword, index) => {
        const item = document.createElement('div');
        item.className = 'keyword-item';
        item.innerHTML = `
            <span>${keyword}</span>
            <div class="keyword-actions">
                <button class="delete-keyword" data-index="${index}">❌</button>
            </div>
        `;
        keywordList.appendChild(item);
    });
    
    // Добавляем обработчики для удаления ключевых слов
    document.querySelectorAll('.delete-keyword').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            keywords.splice(index, 1);
            
            // Сохраняем в Firebase
            if (currentSessionId) {
                db.saveToFirebase('keywords', keywords);
                db.updateTimestamp();
            }
            
            renderKeywords();
            showToast('Ключевое слово удалено');
        });
    });
}

// Показ модального окна с URL для совместного доступа
function showShareModal() {
    if (!currentSessionId) {
        showToast("Сначала создайте или подключитесь к сессии", false);
        return;
    }
    
    const shareOverlay = document.getElementById('shareOverlay');
    const shareUrl = document.getElementById('shareUrl');
    
    if (shareOverlay && shareUrl) {
        const url = new URL(window.location.href);
        url.searchParams.set('session', currentSessionId);
        shareUrl.value = url.toString();
        
        shareOverlay.classList.add('active');
    }
}

// Инициализация модальных окон
function initModals() {
    // Закрытие модальных окон
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.overlay').forEach(overlay => {
                overlay.classList.remove('active');
            });
        });
    });
    
    // Закрытие по клику на overlay
    document.querySelectorAll('.overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
            }
        });
    });
    
    // Копирование URL
    const copyUrlBtn = document.getElementById('copyUrlBtn');
    if (copyUrlBtn) {
        copyUrlBtn.addEventListener('click', () => {
            const shareUrl = document.getElementById('shareUrl');
            if (shareUrl) {
                shareUrl.select();
                document.execCommand('copy');
                showToast('Ссылка скопирована в буфер обмена');
            }
        });
    }
    
    // Создание новой сессии
    const newSessionBtn = document.getElementById('newSessionBtn');
    if (newSessionBtn) {
        newSessionBtn.addEventListener('click', () => {
            db.disconnect();
            db.createNewSession();
            document.getElementById('shareOverlay').classList.remove('active');
        });
    }
}