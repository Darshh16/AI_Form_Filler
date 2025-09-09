// popup.js - Fixed version with better error handling
document.addEventListener('DOMContentLoaded', async () => {
  console.log('🎯 Popup loaded');
  const popup = new PopupController();
  await popup.init();
});

class PopupController {
  constructor() {
    this.profileStatus = document.getElementById('profileStatus');
    this.aiStatus = document.getElementById('aiStatus');
    this.fillCurrentFormBtn = document.getElementById('fillCurrentForm');
    this.openOptionsBtn = document.getElementById('openOptions');
    this.detectFormsBtn = document.getElementById('detectForms');
    this.clearAllFieldsBtn = document.getElementById('clearAllFields');
  }
  
  async init() {
    console.log('🚀 Initializing popup controller');
    await this.updateStatus();
    this.bindEvents();
    await this.updateFormCount();
  }
  
  async updateStatus() {
    try {
      console.log('📊 Updating status...');
      
      // Check profile status
      const profileData = await this.getStorageData('userProfile');
      const profile = profileData.userProfile || {};
      
      console.log('👤 Profile data:', profile);
      
      const hasProfile = profile.name || profile.email || profile.phone;
      this.profileStatus.textContent = hasProfile ? 'Configured' : 'Not set';
      this.profileStatus.className = hasProfile ? 'status-value success' : 'status-value error';
      
      // Check AI status
      const aiData = await this.getStorageData('aiSettings');
      const aiSettings = aiData.aiSettings || {};
      
      console.log('🤖 AI settings:', { enabled: aiSettings.enabled, hasKey: !!aiSettings.apiKey });
      
      const hasAI = aiSettings.enabled && aiSettings.apiKey;
      this.aiStatus.textContent = hasAI ? 'Enabled' : 'Disabled';
      this.aiStatus.className = hasAI ? 'status-value success' : 'status-value error';
      
    } catch (error) {
      console.error('❌ Failed to update status:', error);
      this.showNotification('Failed to load extension status', 'error');
    }
  }
  
  bindEvents() {
    this.fillCurrentFormBtn.addEventListener('click', async () => {
      console.log('🖱️ Fill Current Form clicked');
      await this.fillCurrentForm();
    });
    
    this.openOptionsBtn.addEventListener('click', () => {
      console.log('⚙️ Opening options page');
      chrome.runtime.openOptionsPage();
      window.close();
    });
    
    this.detectFormsBtn.addEventListener('click', async () => {
      console.log('🔍 Detect forms clicked');
      await this.updateFormCount();
    });
    
    this.clearAllFieldsBtn.addEventListener('click', async () => {
      console.log('🗑️ Clear all fields clicked');
      await this.clearAllFields();
    });
  }
  
  async fillCurrentForm() {
    try {
      // Show loading state
      this.fillCurrentFormBtn.textContent = 'Filling...';
      this.fillCurrentFormBtn.disabled = true;
      
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('📍 Current tab:', tab.url);
      
      // Check if we can access this tab
      if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
        throw new Error('Cannot access Chrome internal pages');
      }
      
      const response = await this.sendMessageToTab(tab.id, {
        action: 'fillAllForms'
      });
      
      console.log('✅ Fill response:', response);
      
      if (response.success) {
        this.showNotification(`Filled ${response.result.filled} fields!`, 'success');
      } else {
        throw new Error(response.error || 'Unknown error');
      }
      
    } catch (error) {
      console.error('❌ Failed to fill forms:', error);
      this.showNotification(`Failed to fill forms: ${error.message}`, 'error');
    } finally {
      // Reset button state
      this.fillCurrentFormBtn.textContent = 'Fill Current Form';
      this.fillCurrentFormBtn.disabled = false;
    }
  }
  
  async updateFormCount() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Check if we can access this tab
      if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
        this.detectFormsBtn.textContent = 'Forms Found (0)';
        return;
      }
      
      const response = await this.sendMessageToTab(tab.id, {
        action: 'countForms'
      });
      
      console.log('📊 Form count response:', response);
      
      const count = response.count || 0;
      this.detectFormsBtn.textContent = `Forms Found (${count})`;
      
    } catch (error) {
      console.error('⚠️ Failed to count forms:', error);
      this.detectFormsBtn.textContent = 'Forms Found (?)';
    }
  }
  
  async clearAllFields() {
    try {
      if (!confirm('Are you sure you want to clear all form fields on this page?')) {
        return;
      }
      
      // Show loading state
      this.clearAllFieldsBtn.textContent = 'Clearing...';
      this.clearAllFieldsBtn.disabled = true;
      
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      const response = await this.sendMessageToTab(tab.id, {
        action: 'clearAllFields'
      });
      
      console.log('🗑️ Clear response:', response);
      
      if (response.success) {
        this.showNotification(`Cleared ${response.result.cleared} fields!`, 'success');
      } else {
        throw new Error(response.error || 'Unknown error');
      }
      
    } catch (error) {
      console.error('❌ Failed to clear fields:', error);
      this.showNotification(`Failed to clear fields: ${error.message}`, 'error');
    } finally {
      // Reset button state
      this.clearAllFieldsBtn.textContent = 'Clear All Fields';
      this.clearAllFieldsBtn.disabled = false;
    }
  }
  
  async sendMessageToTab(tabId, message) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Message timeout - content script may not be loaded'));
      }, 5000);
      
      chrome.tabs.sendMessage(tabId, message, (response) => {
        clearTimeout(timeout);
        
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (!response) {
          reject(new Error('No response from content script'));
        } else {
          resolve(response);
        }
      });
    });
  }
  
  getStorageData(key) {
    return new Promise((resolve) => {
      chrome.storage.local.get(key, (data) => {
        if (chrome.runtime.lastError) {
          console.error('Storage error:', chrome.runtime.lastError);
          resolve({});
        } else {
          resolve(data);
        }
      });
    });
  }
  
  showNotification(message, type = 'info') {
    console.log(`📢 Notification: ${message} (${type})`);
    
    // Remove existing notifications
    const existing = document.querySelectorAll('.notification');
    existing.forEach(n => n.remove());
    
    // Create new notification
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Style the notification
    const colors = {
      success: '#137333',
      error: '#d93025',
      info: '#1a73e8'
    };
    
    notification.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      right: 10px;
      background: ${colors[type] || colors.info};
      color: white;
      padding: 12px 16px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      z-index: 10000;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      animation: slideIn 0.3s ease-out;
    `;
    
    // Add animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateY(-100%); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(notification);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
      notification.style.animation = 'slideIn 0.3s ease-out reverse';
      setTimeout(() => {
        notification.remove();
        style.remove();
      }, 300);
    }, 4000);
  }
}