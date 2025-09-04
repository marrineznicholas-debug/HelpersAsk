// Основной файл приложения

// Глобальные переменные для хранения данных
let mainData = [];
let errorsData = [];
let stats = {
    notesAdded: 0,
    rowsDeleted: 0,
    errorsCount: 0,
    totalProcessed: 0
};

let keywords = [];
let currentSessionId = null;

document.addEventListener('DOMContentLoaded', function() {
    // Инициализация модальных окон
    initModals();
    
    // Элементы DOM
    const inputData = document.getElementById('inputData');
    const parseBtn = document.getElementById('parseBtn');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const copyErrorsBtn = document.getElementById('copyErrorsBtn');
    const statsBtn = document.getElementById('statsBtn');
    const keywordsBtn = document.getElementById('keywordsBtn');
    const shareBtn = document.getElementById('shareBtn');
    const mainTableBody = document.getElementById('mainTableBody');
    const errorsTableBody = document.getElementById('errorsTableBody');
    const emptyMain = document.getElementById('emptyMain');
    const emptyErrors = document.getElementById('emptyErrors');
    
    // Элементы модальных окон
    const statsOverlay = document.getElementById('statsOverlay');
    const keywordsOverlay = document.getElementById('keywordsOverlay');
    const modalNotesCount = document.getElementById('modalNotesCount');
    const modalDeletedCount = document.getElementById('modalDeletedCount');
    const modalErrorsCount = document.getElementById('modalErrorsCount');
    const modalTotalCount = document.getElementById('modalTotalCount');
    const newKeywordInput = document.getElementById('newKeyword');
    const addKeywordBtn = document.getElementById('addKeywordBtn');
    const keywordList = document.getElementById('keywordList');
    const deleteByKeywordsBtn = document.getElementById('deleteByKeywordsBtn');
    
    // Регулярное выражение для парсинга данных
    const regex = /Администратор (\w+) ответил на репорт (\w+): Вопрос:(.*?) Ответ:(.*)/;
    
    // Проверяем, есть ли параметр сессии в URL
    const urlParams = new URLSearchParams(window.location.search);
    const sessionParam = urlParams.get('session');
    
    if (sessionParam) {
        // Подключаемся к существующей сессии
        db.connectToSession(sessionParam);
    } else {
        // Создаем новую сессию
        db.createNewSession();
    }
    
    // Обработчики модальных окон
    statsBtn.addEventListener('click', () => {
        statsOverlay.classList.add('active');
        updateStats();
    });
    
    keywordsBtn.addEventListener('click', () => {
        keywordsOverlay.classList.add('active');
    });
    
    shareBtn.addEventListener('click', () => {
        showShareModal();
    });
    
    // Добавление ключевого слова
    addKeywordBtn.addEventListener('click', () => {
        const keyword = newKeywordInput.value.trim();
        if (keyword && !keywords.includes(keyword)) {
            keywords.push(keyword);
            
            // Сохраняем в Firebase
            if (currentSessionId) {
                db.saveToFirebase('keywords', keywords);
                db.updateTimestamp();
            }
            
            renderKeywords();
            newKeywordInput.value = '';
            showToast('Ключевое слово добавлено');
        } else if (keywords.includes(keyword)) {
            showToast('Это слово уже есть в списке', false);
        }
    });
    
    // Удаление по ключевым словам
    deleteByKeywordsBtn.addEventListener('click', () => {
        if (keywords.length === 0) {
            showToast('Нет ключевых слов для удаления', false);
            return;
        }
        
        let deletedCount = 0;
        const remainingData = [];
        
        for (const item of mainData) {
            let shouldDelete = false;
            
            for (const keyword of keywords) {
                if (
                    item.question.toLowerCase().includes(keyword.toLowerCase()) ||
                    item.answer.toLowerCase().includes(keyword.toLowerCase())
                ) {
                    shouldDelete = true;
                    break;
                }
            }
            
            if (shouldDelete) {
                deletedCount++;
            } else {
                remainingData.push(item);
            }
        }
        
        mainData = remainingData;
        stats.rowsDeleted += deletedCount;
        stats.totalProcessed += deletedCount;
        
        // Сохраняем в Firebase
        if (currentSessionId) {
            db.saveToFirebase('mainData', mainData);
            db.saveToFirebase('stats', stats);
            db.updateTimestamp();
        }
        
        updateStats();
        renderMainTable();
        updateEmptyStates();
        
        showToast(`Удалено ${deletedCount} строк по ключевым словам`);
    });
    
    // Обработчик кнопки парсинга
    parseBtn.addEventListener('click', function() {
        const text = inputData.value.trim();
        if (!text) {
            showToast('Введите данные для обработки!', false);
            return;
        }
        
        // Сохраняем текст в Firebase
        if (currentSessionId) {
            db.saveToFirebase('inputText', text);
            db.updateTimestamp();
        }
        
        const lines = text.split('\n');
        const newData = [];
        
        lines.forEach(line => {
            const match = line.match(regex);
            if (match) {
                newData.push({
                    admin: match[1],
                    reporter: match[2],
                    question: match[3].trim(),
                    answer: match[4].trim(),
                    note: ''
                });
            }
        });
        
        if (newData.length === 0) {
            showToast('Не удалось распознать данные. Проверьте формат.', false);
            return;
        }
        
        // Добавляем новые данные к существующим
        mainData = [...mainData, ...newData];
        stats.totalProcessed += newData.length;
        
        // Сохраняем в Firebase
        if (currentSessionId) {
            db.saveToFirebase('mainData', mainData);
            db.saveToFirebase('stats', stats);
            db.updateTimestamp();
        }
        
        renderMainTable();
        updateEmptyStates();
        updateStats();
        
        // Юмористическое сообщение
        const jokes = [
            "Данные загружены! Надеюсь, администраторы знали, что делали...",
            "Готово! Ищем косяки в работе админов...",
            "Таблица создана! Приготовьтесь к увлекательному разбору полетов!",
            "Обработка завершена. Найдено потенциальных жертв для разбора: " + newData.length
        ];
        showToast(jokes[Math.floor(Math.random() * jokes.length)]);
    });
    
    // Обработчик кнопки очистки
    clearAllBtn.addEventListener('click', function() {
        if (confirm("Точно удалить все данные? Это действие нельзя отменить!")) {
            clearAllData();
            updateEmptyStates();
            showToast("Таблицы очищены! Чистый лист - новые возможности! 😊");
        }
    });
    
    // Обработчик кнопки копирования ошибок
    copyErrorsBtn.addEventListener('click', function() {
        if (errorsData.length === 0) {
            showToast("Нет данных для копирования!", false);
            return;
        }
        
        // Создаем временный textarea для копирования
        const textarea = document.createElement('textarea');
        textarea.style.position = 'fixed';
        textarea.style.opacity = 0;
        
        // Формируем текст для копирования
        let text = "Репорт\tПримечание\n";
        errorsData.forEach(error => {
            text += `${error.report}\t${error.note}\n`;
        });
        
        textarea.value = text;
        document.body.appendChild(textarea);
        
        textarea.select();
        textarea.setSelectionRange(0, 99999); // Для мобильных устройств
        
        try {
            const successful = document.execCommand('copy');
            if (successful) {
                showToast("Данные скопированы в буфер обмена!");
            } else {
                showToast("Не удалось скопировать данные", false);
            }
        } catch (err) {
            showToast("Ошибка при копировании: " + err, false);
        }
        
        document.body.removeChild(textarea);
    });
    
    // Удаление строки из основной таблицы
    function deleteRow(index) {
        if (index < 0 || index >= mainData.length) return;
        
        // Удаляем из основной таблицы
        mainData.splice(index, 1);
        
        // Сохраняем в Firebase
        if (currentSessionId) {
            db.saveToFirebase('mainData', mainData);
            db.updateTimestamp();
        }
        
        renderMainTable();
        updateEmptyStates();
        showToast("Хелпер красавчик, ответил без ошибок. Строка удалена 🎉");
    }
    
    // Перемещение строки в ошибки
    function moveToErrors(index) {
        if (index < 0 || index >= mainData.length) return;
        
        const item = mainData[index];
        const noteText = item.note;
        
        if (!noteText) {
            return;
        }
        
        // Анимация перемещения
        const row = mainTableBody.querySelector(`tr[data-index="${index}"]`);
        if (row) {
            row.classList.add('moving');
            
            setTimeout(() => {
                // Формируем полную строку репорта
                const reportText = `Администратор ${item.admin} ответил на репорт ${item.reporter}: Вопрос:${item.question} Ответ:${item.answer}`;
                
                // Добавляем в ошибки
                errorsData.push({
                    report: reportText,
                    note: noteText,
                    originalIndex: index
                });
                
                // Обновляем счетчик ошибок
                stats.errorsCount = errorsData.length;
                updateStats();
                
                // Удаляем из основной таблицы
                mainData.splice(index, 1);
                
                // Сохраняем в Firebase
                if (currentSessionId) {
                    db.saveToFirebase('mainData', mainData);
                    db.saveToFirebase('errorsData', errorsData);
                    db.saveToFirebase('stats', stats);
                    db.updateTimestamp();
                }
                
                renderMainTable();
                renderErrorsTable();
                updateEmptyStates();
                
                // Юмористическое сообщение
                const jokes = [
                    "Репорт перемещен в ошибки! Кто-то сегодня не выспался...",
                    "Добавлено в ошибки! Надо же кому-то работать!",
                    "Еще один проблемный репорт! Админы, соберитесь!",
                    "Ошибка зафиксирована! Надеюсь, это не системная проблема..."
                ];
                showToast(jokes[Math.floor(Math.random() * jokes.length)]);
            }, 700);
        }
    }
    
    // Восстановление из ошибок
    function restoreFromErrors(index) {
        if (index < 0 || index >= errorsData.length) return;
        
        const error = errorsData[index];
        
        // Парсим текст обратно в данные
        const match = error.report.match(regex);
        if (!match) {
            showToast("Не удалось восстановить данные из этой ошибки.", false);
            return;
        }
        
        // Добавляем в основную таблицу
        mainData.push({
            admin: match[1],
            reporter: match[2],
            question: match[3].trim(),
            answer: match[4].trim(),
            note: '' // Очищаем примечание при восстановлении
        });
        
        // Удаляем из ошибок
        errorsData.splice(index, 1);
        
        // Обновляем счетчик ошибок
        stats.errorsCount = errorsData.length;
        updateStats();
        
        // Сохраняем в Firebase
        if (currentSessionId) {
            db.saveToFirebase('mainData', mainData);
            db.saveToFirebase('errorsData', errorsData);
            db.saveToFirebase('stats', stats);
            db.updateTimestamp();
        }
        
        renderMainTable();
        renderErrorsTable();
        updateEmptyStates();
        
        showToast("Репорт восстановлен из ошибок! Дадим ему второй шанс!");
    }
    
    // Удаление ошибки
    function deleteError(index) {
        if (index < 0 || index >= errorsData.length) return;
        
        // Удаляем из ошибок
        errorsData.splice(index, 1);
        
        // Обновляем счетчик ошибок
        stats.errorsCount = errorsData.length;
        updateStats();
        
        // Сохраняем в Firebase
        if (currentSessionId) {
            db.saveToFirebase('errorsData', errorsData);
            db.saveToFirebase('stats', stats);
            db.updateTimestamp();
        }
        
        renderErrorsTable();
        updateEmptyStates();
        showToast("Хелпер красавчик, ответил без ошибок. Строка удалена 🎉");
    }
    
    // Очистка всех данных
    function clearAllData() {
        mainData = [];
        errorsData = [];
        
        // Сбрасываем статистику
        stats = {
            notesAdded: 0,
            rowsDeleted: 0,
            errorsCount: 0,
            totalProcessed: 0
        };
        
        // Сохраняем в Firebase
        if (currentSessionId) {
            db.saveToFirebase('mainData', mainData);
            db.saveToFirebase('errorsData', errorsData);
            db.saveToFirebase('stats', stats);
            db.saveToFirebase('inputText', '');
            db.updateTimestamp();
        }
        
        updateStats();
        
        mainTableBody.innerHTML = '';
        errorsTableBody.innerHTML = '';
        inputData.value = '';
    }
});