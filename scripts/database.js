// Инициализация Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDZqFPUz8zGRh-c2CK8B23EIIAdQpRLMPU",
  authDomain: "projectm-2b339.firebaseapp.com",
  projectId: "projectm-2b339",
  databaseURL: "https://projectm-2b339-default-rtdb.firebaseio.com",
  storageBucket: "projectm-2b339.firebasestorage.app",
  messagingSenderId: "614291025865",
  appId: "1:614291025865:web:f090cb45b8724dc4b38218",
  measurementId: "G-DPZGSZML24"
};

// Инициализируем Firebase
try {
    firebase.initializeApp(firebaseConfig);
} catch (error) {
    console.error("Ошибка инициализации Firebase:", error);
}

const database = firebase.database();

// Текущая сессия
let currentSessionId = null;
let isOnline = false;

// Функции для работы с базой данных
const db = {
    // Подключение к сессии
    connectToSession(sessionId) {
        currentSessionId = sessionId;
        
        // Сохраняем ID сессии в URL
        const url = new URL(window.location);
        url.searchParams.set('session', sessionId);
        window.history.replaceState({}, '', url);
        
        // Загружаем данные сессии
        this.loadSessionData(sessionId);
        
        // Слушаем изменения в реальном времени
        this.setupRealtimeListeners(sessionId);
        
        // Обновляем статус подключения
        this.updateConnectionStatus(true);
        
        // Показываем уведомление
        showToast(`Подключено к сессии: ${sessionId}`, true);
    },
    
    // Создание новой сессии
    createNewSession() {
        const newSessionId = generateSessionId();
        currentSessionId = newSessionId;
        
        // Сохраняем ID сессии в URL
        const url = new URL(window.location);
        url.searchParams.set('session', newSessionId);
        window.history.replaceState({}, '', url);
        
        // Инициализируем данные сессии
        const sessionData = {
            mainData: [],
            errorsData: [],
            stats: {
                notesAdded: 0,
                rowsDeleted: 0,
                errorsCount: 0,
                totalProcessed: 0
            },
            keywords: [],
            inputText: "",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        // Сохраняем данные в Firebase
        database.ref('sessions/' + newSessionId).set(sessionData)
            .then(() => {
                // Устанавливаем слушатели реального времени
                this.setupRealtimeListeners(newSessionId);
                
                // Обновляем статус подключения
                this.updateConnectionStatus(true);
                
                // Показываем уведомление
                showToast(`Создана новая сессия: ${newSessionId}`, true);
            })
            .catch(error => {
                console.error("Ошибка создания сессии:", error);
                showToast("Ошибка создания сессии", false);
            });
    },
    
    // Загрузка данных сессии
    loadSessionData(sessionId) {
        database.ref('sessions/' + sessionId).once('value')
            .then(snapshot => {
                const data = snapshot.val();
                if (data) {
                    // Обновляем локальные данные
                    if (data.mainData) mainData = data.mainData;
                    if (data.errorsData) errorsData = data.errorsData;
                    if (data.stats) stats = data.stats;
                    if (data.keywords) keywords = data.keywords;
                    if (data.inputText) document.getElementById('inputData').value = data.inputText;
                    
                    // Обновляем UI
                    renderMainTable();
                    renderErrorsTable();
                    renderKeywords();
                    updateEmptyStates();
                    updateStats();
                    
                    showToast(`Данные сессии загружены`, true);
                } else {
                    showToast("Сессия не найдена", false);
                }
            })
            .catch(error => {
                console.error("Ошибка загрузки данных:", error);
                showToast("Ошибка загрузки данных сессии", false);
            });
    },
    
    // Настройка слушателей реального времени
    setupRealtimeListeners(sessionId) {
        // Слушаем изменения в основных данных
        database.ref('sessions/' + sessionId + '/mainData').on('value', snapshot => {
            if (snapshot.exists() && !arraysEqual(mainData, snapshot.val())) {
                mainData = snapshot.val();
                renderMainTable();
                updateEmptyStates();
            }
        });
        
        // Слушаем изменения в ошибках
        database.ref('sessions/' + sessionId + '/errorsData').on('value', snapshot => {
            if (snapshot.exists() && !arraysEqual(errorsData, snapshot.val())) {
                errorsData = snapshot.val();
                renderErrorsTable();
                updateEmptyStates();
            }
        });
        
        // Слушаем изменения в статистике
        database.ref('sessions/' + sessionId + '/stats').on('value', snapshot => {
            if (snapshot.exists() && !objectsEqual(stats, snapshot.val())) {
                stats = snapshot.val();
                updateStats();
            }
        });
        
        // Слушаем изменения в ключевых словах
        database.ref('sessions/' + sessionId + '/keywords').on('value', snapshot => {
            if (snapshot.exists() && !arraysEqual(keywords, snapshot.val())) {
                keywords = snapshot.val();
                renderKeywords();
            }
        });
        
        // Слушаем изменения в тексте
        database.ref('sessions/' + sessionId + '/inputText').on('value', snapshot => {
            if (snapshot.exists() && document.getElementById('inputData').value !== snapshot.val()) {
                document.getElementById('inputData').value = snapshot.val();
            }
        });
        
        // Слушаем статус подключения
        database.ref('.info/connected').on('value', snapshot => {
            isOnline = snapshot.val() === true;
            this.updateConnectionStatus(isOnline);
        });
    },
    
    // Сохранение данных в Firebase
    saveToFirebase(path, data) {
        if (!currentSessionId || !isOnline) return;
        
        database.ref('sessions/' + currentSessionId + '/' + path).set(data)
            .catch(error => {
                console.error("Ошибка сохранения в Firebase:", error);
            });
    },
    
    // Обновление времени изменения
    updateTimestamp() {
        if (!currentSessionId || !isOnline) return;
        
        database.ref('sessions/' + currentSessionId + '/updatedAt').set(new Date().toISOString())
            .catch(error => {
                console.error("Ошибка обновления времени:", error);
            });
    },
    
    // Обновление статуса подключения
    updateConnectionStatus(connected) {
        const statusElement = document.getElementById('connectionStatus');
        if (statusElement) {
            statusElement.textContent = connected ? 'Онлайн' : 'Офлайн';
            statusElement.className = connected ? 'connection-status connected' : 'connection-status disconnected';
        }
    },
    
    // Отключение от сессии
    disconnect() {
        if (currentSessionId) {
            database.ref('sessions/' + currentSessionId).off();
            currentSessionId = null;
            
            // Убираем параметр сессии из URL
            const url = new URL(window.location);
            url.searchParams.delete('session');
            window.history.replaceState({}, '', url);
            
            this.updateConnectionStatus(false);
            showToast("Отключено от сессии", true);
        }
    }
};

// Вспомогательные функции для сравнения массивов и объектов
function arraysEqual(a, b) {
    if (a === b) return true;
    if (a == null || b == null) return false;
    if (a.length !== b.length) return false;
    
    for (let i = 0; i < a.length; i++) {
        if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return false;
    }
    return true;
}

function objectsEqual(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
}