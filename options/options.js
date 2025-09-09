// options.js
document.addEventListener('DOMContentLoaded', () => {
  const options = new OptionsController();
  options.init();
});

class OptionsController {
  constructor() {
    this.profileForm = document.getElementById('profileForm');
    this.aiForm = document.getElementById('aiForm');
    this.status = document.getElementById('status');
    
    // Profile fields
    this.nameField = document.getElementById('name');
    this.emailField = document.getElementById('email');
    this.phoneField = document.getElementById('phone');
    this.addressField = document.getElementById('address');
    this.companyField = document.getElementById('company');
    this.positionField = document.getElementById('position');
    
    // AI fields
    this.aiEnabledField = document.getElementById('aiEnabled');
    this.apiKeyField = document.getElementById('apiKey');
    
    // Buttons
    this.testAIBtn = document.getElementById('testAI');
    this.exportDataBtn = document.getElementById('exportData');
    this.importDataBtn = document.getElementById('importData');
    this.importFileInput = document.getElementById('importFile');
    this.clearDataBtn = document.getElementById('clearData');
  }
  
  async init() {
    await this.loadSettings();
    this.bindEvents();
  }
  
  async loadSettings() {
    try {
      // Load profile data
      const profileData = await this.getStorageData('userProfile');
      const profile = profileData.userProfile || {};
      
      this.nameField.value = profile.name || '';
      this.emailField.value = profile.email || '';
      this.phoneField.value = profile.phone || '';
      this.addressField.value = profile.address || '';
      this.companyField.value = profile.company || '';
      this.positionField.value = profile.position || '';
      
      // Load AI settings
      const aiData = await this.getStorageData('aiSettings');
      const aiSettings = aiData.aiSettings || {};
      
      this.aiEnabledField.checked = aiSettings.enabled || false;
      this.apiKeyField.value = aiSettings.apiKey || '';
      
    } catch (error) {
      console.error('Failed to load settings:', error);
      this.showStatus('Failed to load settings', 'error');
    }
  }
  
  bindEvents() {
    // Profile form
    this.profileForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveProfile();
    });
    
    // AI form
    this.aiForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveAISettings();
    });
    
    // Test AI connection
    this.testAIBtn.addEventListener('click', () => {
      this.testAIConnection();
    });
    
    // Data management
    this.exportDataBtn.addEventListener('click', () => {
      this.exportData();
    });
    
    this.importDataBtn.addEventListener('click', () => {
      this.importFileInput.click();
    });
    
    this.importFileInput.addEventListener('change', (e) => {
      this.importData(e.target.files[0]);
    });
    
    this.clearDataBtn.addEventListener('click', () => {
      this.clearAllData();
    });
  }
  
  async saveProfile() {
    try {
      const profile = {
        name: this.nameField.value.trim(),
        email: this.emailField.value.trim(),
        phone: this.phoneField.value.trim(),
        address: this.addressField.value.trim(),
        company: this.companyField.value.trim(),
        position: this.positionField.value.trim()
      };
      
      await chrome.storage.local.set({ userProfile: profile });
      this.showStatus('Profile saved successfully!', 'success');
      
    } catch (error) {
      console.error('Failed to save profile:', error);
      this.showStatus('Failed to save profile', 'error');
    }
  }
  
  async saveAISettings() {
    try {
      const aiSettings = {
        enabled: this.aiEnabledField.checked,
        apiKey: this.apiKeyField.value.trim()
      };
      
      await chrome.storage.local.set({ aiSettings });
      this.showStatus('AI settings saved successfully!', 'success');
      
    } catch (error) {
      console.error('Failed to save AI settings:', error);
      this.showStatus('Failed to save AI settings', 'error');
    }
  }
  
  async testAIConnection() {
    const apiKey = this.apiKeyField.value.trim();
    
    if (!apiKey) {
      this.showStatus('Please enter an API key first', 'error');
      return;
    }
    
    this.testAIBtn.textContent = 'Testing...';
    this.testAIBtn.disabled = true;
    
    try {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });
      
      if (response.ok) {
        this.showStatus('API connection successful!', 'success');
      } else {
        this.showStatus('API connection failed. Check your key.', 'error');
      }
      
    } catch (error) {
      console.error('API test failed:', error);
      this.showStatus('API connection failed', 'error');
    } finally {
      this.testAIBtn.textContent = 'Test Connection';
      this.testAIBtn.disabled = false;
    }
  }
  
  async exportData() {
    try {
      const data = await chrome.storage.local.get(null);
      
      const exportData = {
        userProfile: data.userProfile || {},
        aiSettings: { ...data.aiSettings, apiKey: '' }, // Don't export API key
        exportDate: new Date().toISOString(),
        version: '1.0'
      };
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      });
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `auto-form-filler-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      
      URL.revokeObjectURL(url);
      this.showStatus('Data exported successfully!', 'success');
      
    } catch (error) {
      console.error('Failed to export data:', error);
      this.showStatus('Failed to export data', 'error');
    }
  }
  
  async importData(file) {
    if (!file) return;
    
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      if (data.userProfile) {
        await chrome.storage.local.set({ userProfile: data.userProfile });
      }
      
      if (data.aiSettings) {
        // Don't import API key for security
        const aiSettings = { ...data.aiSettings, apiKey: this.apiKeyField.value };
        await chrome.storage.local.set({ aiSettings });
      }
      
      await this.loadSettings();
      this.showStatus('Data imported successfully!', 'success');
      
    } catch (error) {
      console.error('Failed to import data:', error);
      this.showStatus('Failed to import data. Invalid file format.', 'error');
    }
  }
  
  async clearAllData() {
    if (!confirm('Are you sure you want to clear all data? This cannot be undone.')) {
      return;
    }
    
    try {
      await chrome.storage.local.clear();
      await this.loadSettings();
      this.showStatus('All data cleared successfully!', 'success');
      
    } catch (error) {
      console.error('Failed to clear data:', error);
      this.showStatus('Failed to clear data', 'error');
    }
  }
  
  getStorageData(key) {
    return new Promise((resolve) => {
      chrome.storage.local.get(key, resolve);
    });
  }
  
  showStatus(message, type = 'info') {
    this.status.textContent = message;
    this.status.className = `status ${type}`;
    this.status.style.display = 'block';
    
    setTimeout(() => {
      this.status.style.display = 'none';
    }, 4000);
  }
}