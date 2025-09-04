// Утилитарные функции

// Генерация уникального ID сессии
function generateSessionId() {
    return 'session_' + Math.random().toString(36).substr(2, 9);
}

// Проверка, является ли строка JSON
function isJsonString(str) {
    try {
        JSON.parse(str);
    } catch (e) {
        return false;
    }
    return true;
}

// Форматирование даты
function formatDate(date) {
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return new Date(date).toLocaleDateString('ru-RU', options);
}

// Deep clone объекта
function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

// Ограничение частоты вызова функции
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Экспорт функций для использования в других модулях
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        generateSessionId,
        isJsonString,
        formatDate,
        deepClone,
        debounce
    };
}