// Complete fixed options.js with profile saving and updated Groq model
document.addEventListener('DOMContentLoaded', () => {
  console.log('🎯 Options page loaded');
  const options = new OptionsController();
  options.init();
});

class OptionsController {
  constructor() {
    // Profile form and fields
    this.profileForm = document.getElementById('profileForm');
    this.nameField = document.getElementById('name');
    this.emailField = document.getElementById('email');
    this.phoneField = document.getElementById('phone');
    this.addressField = document.getElementById('address');
    this.companyField = document.getElementById('company');
    this.positionField = document.getElementById('position');
    this.linkedinField = document.getElementById('linkedin');
    
    // AI form and fields
    this.aiForm = document.getElementById('aiForm');
    this.aiEnabledField = document.getElementById('aiEnabled');
    this.aiProviderField = document.getElementById('aiProvider');
    this.groqKeyField = document.getElementById('groqKey');
    this.geminiKeyField = document.getElementById('geminiKey');
    this.openaiKeyField = document.getElementById('openaiKey');
    
    // Buttons and status
    this.testConnectionBtn = document.getElementById('testConnection');
    this.status = document.getElementById('status');
    
    console.log('📋 DOM elements initialized:', {
      profileForm: !!this.profileForm,
      aiForm: !!this.aiForm,
      nameField: !!this.nameField,
      aiEnabledField: !!this.aiEnabledField
    });
  }
  
  async init() {
    await this.loadSettings();
    this.bindEvents();
    this.updateProviderVisibility();
    await this.debugCurrentSettings();
  }
  
  async debugCurrentSettings() {
    const profileData = await this.getStorageData('userProfile');
    const aiData = await this.getStorageData('aiSettings');
    
    console.log('🔍 Current storage state:', {
      profile: profileData,
      ai: aiData
    });
  }
  
  async loadSettings() {
    try {
      console.log('📥 Loading settings...');
      
      // Load profile data
      const profileData = await this.getStorageData('userProfile');
      const profile = profileData.userProfile || profileData || {};
      
      console.log('👤 Loading profile:', profile);
      
      this.nameField.value = profile.name || '';
      this.emailField.value = profile.email || '';
      this.phoneField.value = profile.phone || '';
      this.addressField.value = profile.address || '';
      this.companyField.value = profile.company || '';
      this.positionField.value = profile.position || '';
      this.linkedinField.value = profile.linkedin || '';
      
      // Load AI settings
      const aiData = await this.getStorageData('aiSettings');
      const aiSettings = aiData.aiSettings || aiData || {};
      
      console.log('🤖 Loading AI settings:', aiSettings);
      
      this.aiEnabledField.checked = aiSettings.enabled || false;
      this.aiProviderField.value = aiSettings.provider || 'groq';
      this.groqKeyField.value = aiSettings.groqKey || '';
      this.geminiKeyField.value = aiSettings.geminiKey || '';
      this.openaiKeyField.value = aiSettings.openaiKey || '';
      
      console.log('✅ All settings loaded successfully');
      
    } catch (error) {
      console.error('❌ Failed to load settings:', error);
      this.showStatus('Failed to load settings: ' + error.message, 'error');
    }
  }
  
  bindEvents() {
    // Profile form submission
    this.profileForm.addEventListener('submit', (e) => {
      e.preventDefault();
      console.log('💾 Profile form submitted');
      this.saveProfile();
    });
    
    // AI form submission
    this.aiForm.addEventListener('submit', (e) => {
      e.preventDefault();
      console.log('🤖 AI form submitted');
      this.saveAISettings();
    });
    
    // Provider selection change
    this.aiProviderField.addEventListener('change', () => {
      console.log('🔄 Provider changed to:', this.aiProviderField.value);
      this.updateProviderVisibility();
    });
    
    // Test connection
    this.testConnectionBtn.addEventListener('click', (e) => {
      e.preventDefault();
      console.log('🧪 Test connection clicked');
      this.testAIConnection();
    });
    
    // Debug logging for form interactions
    this.aiEnabledField.addEventListener('change', () => {
      console.log('🎛️ AI enabled changed to:', this.aiEnabledField.checked);
    });
    
    // Log profile field changes
    [this.nameField, this.emailField, this.phoneField].forEach(field => {
      field.addEventListener('input', () => {
        console.log(`📝 ${field.id} updated:`, field.value ? 'SET' : 'EMPTY');
      });
    });
  }
  
  updateProviderVisibility() {
    const provider = this.aiProviderField.value;
    console.log('👁️ Updating visibility for provider:', provider);
    
    // Hide all provider settings
    const providers = ['groq', 'gemini', 'openai'];
    providers.forEach(p => {
      const element = document.getElementById(`${p}Settings`);
      if (element) {
        element.style.display = p === provider ? 'block' : 'none';
      }
    });
  }
  
  async saveProfile() {
    try {
      console.log('💾 Saving profile...');
      
      const profile = {
        name: this.nameField.value.trim(),
        email: this.emailField.value.trim(),
        phone: this.phoneField.value.trim(),
        address: this.addressField.value.trim(),
        company: this.companyField.value.trim(),
        position: this.positionField.value.trim(),
        linkedin: this.linkedinField.value.trim()
      };
      
      console.log('📤 Profile to save:', profile);
      
      // Save to storage
      await chrome.storage.local.set({ userProfile: profile });
      
      // Verify it was saved
      const verification = await this.getStorageData('userProfile');
      console.log('✅ Profile verification:', verification);
      
      this.showStatus('✅ Profile saved successfully! 👤', 'success');
      
    } catch (error) {
      console.error('❌ Failed to save profile:', error);
      this.showStatus('❌ Failed to save profile: ' + error.message, 'error');
    }
  }
  
  async saveAISettings() {
    try {
      console.log('🤖 Saving AI settings...');
      
      const aiSettings = {
        enabled: this.aiEnabledField.checked,
        provider: this.aiProviderField.value,
        groqKey: this.groqKeyField.value.trim(),
        geminiKey: this.geminiKeyField.value.trim(),
        openaiKey: this.openaiKeyField.value.trim()
      };
      
      console.log('📤 AI settings to save:', {
        enabled: aiSettings.enabled,
        provider: aiSettings.provider,
        groqKey: aiSettings.groqKey ? 'SET' : 'EMPTY',
        geminiKey: aiSettings.geminiKey ? 'SET' : 'EMPTY'
      });
      
      // Save to storage
      await chrome.storage.local.set({ aiSettings });
      
      // Verify it was saved
      const verification = await this.getStorageData('aiSettings');
      console.log('✅ AI settings verification:', verification);
      
      this.showStatus('✅ AI settings saved successfully! 🤖', 'success');
      
    } catch (error) {
      console.error('❌ Failed to save AI settings:', error);
      this.showStatus('❌ Failed to save AI settings: ' + error.message, 'error');
    }
  }
  
  async testAIConnection() {
    const provider = this.aiProviderField.value;
    
    console.log(`🧪 Testing ${provider} connection...`);
    
    let apiKey = '';
    switch (provider) {
      case 'groq':
        apiKey = this.groqKeyField.value.trim();
        break;
      case 'gemini':
        apiKey = this.geminiKeyField.value.trim();
        break;
      case 'openai':
        apiKey = this.openaiKeyField.value.trim();
        break;
    }
    
    console.log(`🔑 API key for ${provider}:`, apiKey ? 'PROVIDED' : 'MISSING');
    
    if (!apiKey) {
      this.showStatus('❌ Please enter an API key first', 'error');
      return;
    }
    
    this.testConnectionBtn.textContent = 'Testing...';
    this.testConnectionBtn.disabled = true;
    
    try {
      const result = await this.testConnection(provider, apiKey);
      console.log('✅ Connection test successful:', result);
      this.showStatus(`✅ ${result}`, 'success');
      
    } catch (error) {
      console.error('❌ Connection test failed:', error);
      this.showStatus(`❌ ${error.message}`, 'error');
    } finally {
      this.testConnectionBtn.textContent = 'Test Connection';
      this.testConnectionBtn.disabled = false;
    }
  }
  
  async testConnection(provider, apiKey) {
    switch (provider) {
      case 'groq':
        return await this.testGroq(apiKey);
      case 'gemini':
        return await this.testGemini(apiKey);
      case 'openai':
        return await this.testOpenAI(apiKey);
      default:
        throw new Error('Unknown provider');
    }
  }
  
  async testGroq(apiKey) {
    console.log('🚀 Testing Groq connection with updated model...');
    
    // Using the new recommended model
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant', // Updated model name
        messages: [
          {
            role: 'user',
            content: 'Respond with exactly: "Groq connection successful"'
          }
        ],
        max_tokens: 50,
        temperature: 0
      })
    });
    
    console.log('🌐 Groq response status:', response.status);
    
    if (!response.ok) {
      const error = await response.json();
      console.error('❌ Groq API error:', error);
      throw new Error(error.error?.message || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    const message = data.choices[0].message.content;
    
    console.log('🎯 Groq test response:', message);
    return 'Groq connection successful! 🚀 Model: llama-3.1-8b-instant';
  }
  
  async testGemini(apiKey) {
    console.log('🎯 Testing Gemini connection...');
    
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: 'Respond with exactly: "Gemini connection successful"'
          }]
        }],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: 50
        }
      })
    });
    
    console.log('🌐 Gemini response status:', response.status);
    
    if (!response.ok) {
      const error = await response.json();
      console.error('❌ Gemini API error:', error);
      throw new Error(error.error?.message || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.candidates || data.candidates.length === 0) {
      throw new Error('No response from Gemini');
    }
    
    const message = data.candidates[0].content.parts[0].text;
    console.log('🎯 Gemini test response:', message);
    
    return 'Gemini connection successful! 🎯 Student Pro Active';
  }
  
  async testOpenAI(apiKey) {
    console.log('💰 Testing OpenAI connection...');
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'user',
            content: 'Respond with exactly: "OpenAI connection successful"'
          }
        ],
        max_tokens: 50,
        temperature: 0
      })
    });
    
    console.log('🌐 OpenAI response status:', response.status);
    
    if (!response.ok) {
      const error = await response.json();
      console.error('❌ OpenAI API error:', error);
      throw new Error(error.error?.message || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    const message = data.choices[0].message.content;
    
    console.log('💰 OpenAI test response:', message);
    return 'OpenAI connection successful! 💰';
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
  
  showStatus(message, type = 'info') {
    console.log(`📢 Status: ${message} (${type})`);
    
    this.status.textContent = message;
    this.status.className = `status ${type}`;
    this.status.style.display = 'block';
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
      this.status.style.display = 'none';
    }, 5000);
  }
}