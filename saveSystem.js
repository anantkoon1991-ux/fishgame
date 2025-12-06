/**
 * modules/saveSystem.js
 * Save/Load system with localStorage, IndexedDB support, auto-save, versioning
 */

(function(){
  'use strict';

  const SaveSystem = {
    SAVE_KEY: 'fish_game_save',
    INDEXEDDB_NAME: 'FishGameDB',
    INDEXEDDB_STORE: 'saves',
    VERSION: 1,
    autoSaveInterval: null,
    db: null,

    /**
     * Initialize IndexedDB if available
     */
    initDB: function(){
      if(!window.indexedDB){
        console.warn('[SaveSystem] IndexedDB not available');
        return Promise.resolve(false);
      }

      return new Promise((resolve) => {
        const request = indexedDB.open(this.INDEXEDDB_NAME, 1);

        request.onerror = () => {
          console.error('[SaveSystem] IndexedDB error:', request.error);
          resolve(false);
        };

        request.onsuccess = () => {
          this.db = request.result;
          console.log('[SaveSystem] IndexedDB initialized');
          resolve(true);
        };

        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          if(!db.objectStoreNames.contains(this.INDEXEDDB_STORE)){
            db.createObjectStore(this.INDEXEDDB_STORE, {keyPath: 'id'});
            console.log('[SaveSystem] IndexedDB store created');
          }
        };
      });
    },

    /**
     * Save to localStorage (quick save)
     */
    saveToLocalStorage: function(data){
      try {
        const payload = {
          version: this.VERSION,
          date: Date.now(),
          data
        };
        localStorage.setItem(this.SAVE_KEY, JSON.stringify(payload));
        console.log('[SaveSystem] Saved to localStorage');
        return true;
      } catch(err) {
        console.error('[SaveSystem] Failed to save to localStorage:', err);
        return false;
      }
    },

    /**
     * Load from localStorage
     */
    loadFromLocalStorage: function(){
      try {
        const raw = localStorage.getItem(this.SAVE_KEY);
        if(!raw) return null;

        const save = JSON.parse(raw);
        if(save.version !== this.VERSION){
          console.warn(`[SaveSystem] Version mismatch: ${save.version} vs ${this.VERSION}`);
        }
        console.log('[SaveSystem] Loaded from localStorage');
        return save.data || null;
      } catch(err) {
        console.error('[SaveSystem] Failed to load from localStorage:', err);
        return null;
      }
    },

    /**
     * Save to IndexedDB (persistent large saves)
     */
    saveToIndexedDB: function(data){
      if(!this.db) return Promise.reject(new Error('IndexedDB not initialized'));

      return new Promise((resolve, reject) => {
        const tx = this.db.transaction([this.INDEXEDDB_STORE], 'readwrite');
        const store = tx.objectStore(this.INDEXEDDB_STORE);

        const payload = {
          id: 'main',
          version: this.VERSION,
          date: Date.now(),
          data
        };

        const request = store.put(payload);

        request.onerror = () => {
          console.error('[SaveSystem] IndexedDB save error:', request.error);
          reject(request.error);
        };

        request.onsuccess = () => {
          console.log('[SaveSystem] Saved to IndexedDB');
          resolve(true);
        };
      });
    },

    /**
     * Load from IndexedDB
     */
    loadFromIndexedDB: function(){
      if(!this.db) return Promise.reject(new Error('IndexedDB not initialized'));

      return new Promise((resolve, reject) => {
        const tx = this.db.transaction([this.INDEXEDDB_STORE], 'readonly');
        const store = tx.objectStore(this.INDEXEDDB_STORE);
        const request = store.get('main');

        request.onerror = () => {
          console.error('[SaveSystem] IndexedDB load error:', request.error);
          reject(request.error);
        };

        request.onsuccess = () => {
          if(request.result){
            console.log('[SaveSystem] Loaded from IndexedDB');
            resolve(request.result.data);
          } else {
            resolve(null);
          }
        };
      });
    },

    /**
     * Save with fallback (IndexedDB → localStorage)
     */
    save: function(data){
      if(this.db){
        return this.saveToIndexedDB(data)
          .catch(() => {
            console.warn('[SaveSystem] IndexedDB save failed, falling back to localStorage');
            return this.saveToLocalStorage(data);
          });
      } else {
        return Promise.resolve(this.saveToLocalStorage(data));
      }
    },

    /**
     * Load with fallback (IndexedDB → localStorage)
     */
    load: function(){
      if(this.db){
        return this.loadFromIndexedDB()
          .catch(() => {
            console.warn('[SaveSystem] IndexedDB load failed, falling back to localStorage');
            return this.loadFromLocalStorage();
          });
      } else {
        return Promise.resolve(this.loadFromLocalStorage());
      }
    },

    /**
     * Enable auto-save (every 30 seconds)
     */
    enableAutoSave: function(gameStateGetter, interval = 30000){
      if(this.autoSaveInterval){
        clearInterval(this.autoSaveInterval);
      }

      this.autoSaveInterval = setInterval(() => {
        try {
          const state = gameStateGetter();
          this.save(state).catch(err => {
            console.error('[SaveSystem] Auto-save failed:', err);
          });
        } catch(err) {
          console.error('[SaveSystem] Auto-save error:', err);
        }
      }, interval);

      console.log(`[SaveSystem] Auto-save enabled (every ${interval}ms)`);
    },

    /**
     * Disable auto-save
     */
    disableAutoSave: function(){
      if(this.autoSaveInterval){
        clearInterval(this.autoSaveInterval);
        this.autoSaveInterval = null;
        console.log('[SaveSystem] Auto-save disabled');
      }
    },

    /**
     * Delete save
     */
    deleteSave: function(){
      localStorage.removeItem(this.SAVE_KEY);
      
      if(this.db){
        return new Promise((resolve) => {
          const tx = this.db.transaction([this.INDEXEDDB_STORE], 'readwrite');
          const store = tx.objectStore(this.INDEXEDDB_STORE);
          store.delete('main');
          resolve();
        });
      }

      console.log('[SaveSystem] Save deleted');
      return Promise.resolve();
    },

    /**
     * Export save to JSON file
     */
    exportToFile: function(filename = 'fish-game-save.json'){
      this.load().then(data => {
        if(!data){
          alert('No save data to export');
          return;
        }

        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        console.log('[SaveSystem] Save exported to file');
      });
    },

    /**
     * Import save from file
     */
    importFromFile: function(file){
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = JSON.parse(e.target.result);
            this.save(data).then(() => {
              console.log('[SaveSystem] Save imported from file');
              resolve(data);
            }).catch(reject);
          } catch(err) {
            reject(err);
          }
        };
        reader.onerror = reject;
        reader.readAsText(file);
      });
    },

    /**
     * Get save info
     */
    getSaveInfo: function(){
      try {
        const raw = localStorage.getItem(this.SAVE_KEY);
        if(!raw) return null;

        const save = JSON.parse(raw);
        return {
          version: save.version,
          date: new Date(save.date).toLocaleString(),
          timestamp: save.date
        };
      } catch(err) {
        return null;
      }
    }
  };

  // Auto-initialize
  SaveSystem.initDB().catch(err => {
    console.error('[SaveSystem] Initialization error:', err);
  });

  window.SaveSystem = SaveSystem;
  console.log('[SaveSystem] Ready — window.SaveSystem');
})();
