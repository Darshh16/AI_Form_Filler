// utils/storage.js
class StorageManager {
  static async get(key) {
    return new Promise((resolve) => {
      chrome.storage.local.get(key, (data) => {
        resolve(data[key]);
      });
    });
  }
  
  static async set(key, value) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [key]: value }, resolve);
    });
  }
  
  static async getAll() {
    return new Promise((resolve) => {
      chrome.storage.local.get(null, resolve);
    });
  }
  
  static async clear() {
    return new Promise((resolve) => {
      chrome.storage.local.clear(resolve);
    });
  }
  
  static async remove(key) {
    return new Promise((resolve) => {
      chrome.storage.local.remove(key, resolve);
    });
  }
}

// Make it available globally
if (typeof window !== 'undefined') {
  window.StorageManager = StorageManager;
}