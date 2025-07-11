// dataStorage.js - Enhanced Local Database System
class WayzeeDB {
    constructor() {
        this.dbName = 'WayzeeNavigator';
        this.version = 1;
        this.db = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);
            
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // User Profile Store
                if (!db.objectStoreNames.contains('userProfile')) {
                    const profileStore = db.createObjectStore('userProfile', {keyPath: 'id'});
                    profileStore.createIndex('lastUpdated', 'lastUpdated');
                }
                
                // Interaction History Store
                if (!db.objectStoreNames.contains('interactions')) {
                    const interactionStore = db.createObjectStore('interactions', {keyPath: 'id', autoIncrement: true});
                    interactionStore.createIndex('timestamp', 'timestamp');
                    interactionStore.createIndex('type', 'type');
                }
                
                // Goals Store
                if (!db.objectStoreNames.contains('goals')) {
                    const goalsStore = db.createObjectStore('goals', {keyPath: 'id', autoIncrement: true});
                    goalsStore.createIndex('status', 'status');
                    goalsStore.createIndex('category', 'category');
                }
                
                // Progress Tracking Store
                if (!db.objectStoreNames.contains('progress')) {
                    const progressStore = db.createObjectStore('progress', {keyPath: 'id', autoIncrement: true});
                    progressStore.createIndex('goalId', 'goalId');
                    progressStore.createIndex('date', 'date');
                }
                
                // Recommendations Store
                if (!db.objectStoreNames.contains('recommendations')) {
                    const recStore = db.createObjectStore('recommendations', {keyPath: 'id', autoIncrement: true});
                    recStore.createIndex('effectiveness', 'effectiveness');
                    recStore.createIndex('category', 'category');
                }
            };
        });
    }

    async store(storeName, data) {
        const transaction = this.db.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);
        return store.put(data);
    }

    async get(storeName, key) {
        const transaction = this.db.transaction([storeName], 'readonly');
        const store = transaction.objectStore(storeName);
        return store.get(key);
    }

    async getAll(storeName) {
        const transaction = this.db.transaction([storeName], 'readonly');
        const store = transaction.objectStore(storeName);
        return store.getAll();
    }

    async delete(storeName, key) {
        const transaction = this.db.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);
        return store.delete(key);
    }
}

// Initialize global database instance
const wayzeeDB = new WayzeeDB();