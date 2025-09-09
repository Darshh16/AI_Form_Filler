// content.js - Fixed version with better debugging
console.log('🤖 Auto Form Filler content script loaded on:', window.location.href);

class FormFiller {
  constructor() {
    this.userProfile = {};
    this.debugMode = true; // Enable for troubleshooting
    this.init();
  }
  
  async init() {
    this.log('🚀 Initializing FormFiller');
    
    // Get user profile from storage
    this.userProfile = await this.getUserProfile();
    this.log('📝 User profile loaded:', this.userProfile);
    
    // Wait a bit for page to fully load
    setTimeout(() => {
      this.scanForForms();
      this.observePageChanges();
    }, 1000);
  }
  
  log(message, data = null) {
    if (this.debugMode) {
      console.log(`[FormFiller] ${message}`, data || '');
    }
  }
  
  async getUserProfile() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getProfile' }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Error getting profile:', chrome.runtime.lastError);
          resolve({});
        } else {
          resolve(response || {});
        }
      });
    });
  }
  
  scanForForms() {
    // Look for all input elements, not just forms
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input[type="url"], textarea, input:not([type])');
    this.log(`🔍 Found ${inputs.length} fillable inputs`);
    
    inputs.forEach((input, index) => {
      this.log(`📝 Processing input ${index + 1}:`, {
        type: input.type,
        name: input.name,
        placeholder: input.placeholder,
        id: input.id
      });
      this.addAutoFillButton(input);
    });
    
    // Also count forms for popup
    const forms = document.querySelectorAll('form');
    this.log(`📋 Found ${forms.length} forms on page`);
    
    // Store form count for popup to access
    window.formFillerData = {
      formsCount: forms.length,
      inputsCount: inputs.length
    };
  }
  
  addAutoFillButton(input) {
    // Skip if input is hidden or already has button
    if (input.type === 'hidden' || 
        input.type === 'submit' || 
        input.type === 'button' ||
        input.style.display === 'none' ||
        input.parentElement.querySelector('.auto-fill-btn')) {
      return;
    }
    
    this.log('➕ Adding button to input:', input.name || input.placeholder || 'unnamed');
    
    // Create auto-fill button
    const button = document.createElement('button');
    button.className = 'auto-fill-btn';
    button.innerHTML = '🤖';
    button.title = 'Auto fill this field';
    button.type = 'button';
    
    // Enhanced button styling
    button.style.cssText = `
      position: absolute !important;
      right: 8px !important;
      top: 50% !important;
      transform: translateY(-50%) !important;
      background: #4285f4 !important;
      color: white !important;
      border: none !important;
      border-radius: 4px !important;
      width: 28px !important;
      height: 28px !important;
      font-size: 14px !important;
      cursor: pointer !important;
      z-index: 10000 !important;
      display: none !important;
      box-shadow: 0 2px 5px rgba(0,0,0,0.2) !important;
      transition: all 0.2s ease !important;
    `;
    
    // Ensure parent has relative positioning
    const parent = input.parentElement;
    const parentStyle = window.getComputedStyle(parent);
    if (parentStyle.position === 'static') {
      parent.style.position = 'relative';
    }
    
    // Show/hide button events
    const showButton = () => {
      button.style.display = 'block';
      this.log('👁️ Showing button for:', input.name || input.placeholder);
    };
    
    const hideButton = () => {
      setTimeout(() => {
        button.style.display = 'none';
      }, 200);
    };
    
    // Event listeners
    input.addEventListener('focus', showButton);
    input.addEventListener('mouseenter', showButton);
    input.addEventListener('blur', hideButton);
    input.addEventListener('mouseleave', hideButton);
    
    // Keep button visible when hovering over it
    button.addEventListener('mouseenter', () => {
      button.style.display = 'block';
    });
    
    // Handle button click - THIS IS THE KEY FIX
    button.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      this.log('🖱️ Button clicked for input:', input.name || input.placeholder);
      
      // Visual feedback
      button.innerHTML = '⏳';
      button.style.background = '#ff9800';
      
      try {
        await this.fillField(input);
        
        // Success feedback
        button.innerHTML = '✅';
        button.style.background = '#4caf50';
        
        setTimeout(() => {
          button.innerHTML = '🤖';
          button.style.background = '#4285f4';
        }, 1500);
        
      } catch (error) {
        this.log('❌ Error filling field:', error);
        
        // Error feedback
        button.innerHTML = '❌';
        button.style.background = '#f44336';
        
        setTimeout(() => {
          button.innerHTML = '🤖';
          button.style.background = '#4285f4';
        }, 1500);
      }
    });
    
    // Add button to DOM
    parent.appendChild(button);
    this.log('✅ Button added successfully');
  }
  
  async fillField(input) {
    this.log('🔄 Attempting to fill field:', input.name || input.placeholder);
    
    const fieldType = this.detectFieldType(input);
    this.log('🏷️ Detected field type:', fieldType);
    
    // First, try to fill with stored data
    const storedValue = this.getStoredValue(fieldType);
    
    if (storedValue) {
      this.log('💾 Using stored value:', storedValue);
      this.setInputValue(input, storedValue);
      return;
    }
    
    // If no stored data and AI is enabled, try AI suggestion
    if (this.shouldUseAI(fieldType)) {
      this.log('🤖 Trying AI suggestion for field type:', fieldType);
      
      try {
        const context = this.getFieldContext(input);
        const response = await chrome.runtime.sendMessage({
          action: 'generateAISuggestion',
          fieldType,
          context
        });
        
        if (chrome.runtime.lastError) {
          throw new Error(chrome.runtime.lastError.message);
        }
        
        if (response && response.suggestion) {
          this.log('✨ AI suggestion received:', response.suggestion);
          this.setInputValue(input, response.suggestion);
          return;
        }
        
        if (response && response.error) {
          throw new Error(response.error);
        }
        
      } catch (error) {
        this.log('🚫 AI suggestion failed:', error.message);
        // Fall back to generic message
        this.setInputValue(input, this.getGenericValue(fieldType));
      }
    } else {
      // Use generic fallback
      const genericValue = this.getGenericValue(fieldType);
      if (genericValue) {
        this.log('📝 Using generic value:', genericValue);
        this.setInputValue(input, genericValue);
      } else {
        throw new Error(`No value available for field type: ${fieldType}`);
      }
    }
  }
  
  setInputValue(input, value) {
    // Clear the field first
    input.value = '';
    
    // Set the new value
    input.value = value;
    
    // Trigger all relevant events to ensure the page knows the value changed
    const events = ['input', 'change', 'keyup', 'blur'];
    events.forEach(eventType => {
      const event = new Event(eventType, { bubbles: true, cancelable: true });
      input.dispatchEvent(event);
    });
    
    // Also try React-style events for modern web apps
    try {
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      nativeInputValueSetter.call(input, value);
      
      const inputEvent = new Event('input', { bubbles: true });
      input.dispatchEvent(inputEvent);
    } catch (e) {
      // Ignore errors, fallback to regular method
    }
    
    this.log('✅ Value set successfully:', value);
  }
  
  detectFieldType(input) {
    const name = (input.name || '').toLowerCase();
    const placeholder = (input.placeholder || '').toLowerCase();
    const id = (input.id || '').toLowerCase();
    const label = this.getFieldLabel(input)?.toLowerCase() || '';
    
    const allText = `${name} ${placeholder} ${id} ${label}`;
    
    this.log('🔍 Field detection text:', allText);
    
    // Email detection
    if (input.type === 'email' || allText.includes('email') || allText.includes('e-mail')) {
      return 'email';
    }
    
    // Phone detection
    if (input.type === 'tel' || allText.includes('phone') || allText.includes('mobile') || allText.includes('tel')) {
      return 'phone';
    }
    
    // Name detection
    if (allText.includes('full name') || allText.includes('fullname') || 
        (allText.includes('name') && !allText.includes('user') && !allText.includes('file'))) {
      return 'name';
    }
    
    // Address detection
    if (allText.includes('address') || allText.includes('street') || allText.includes('location')) {
      return 'address';
    }
    
    // Company detection
    if (allText.includes('company') || allText.includes('organization') || allText.includes('employer')) {
      return 'company';
    }
    
    // Position/Job detection
    if (allText.includes('position') || allText.includes('job') || allText.includes('title') || allText.includes('role')) {
      return 'position';
    }
    
    // LinkedIn detection
    if (allText.includes('linkedin') || allText.includes('profile url')) {
      return 'linkedin';
    }
    
    // Bio/About detection
    if (input.tagName.toLowerCase() === 'textarea' || 
        allText.includes('bio') || allText.includes('about') || allText.includes('description')) {
      return 'bio';
    }
    
    // Message/Comment detection
    if (allText.includes('message') || allText.includes('comment') || allText.includes('reason') || allText.includes('note')) {
      return 'message';
    }
    
    return 'general';
  }
  
  getFieldLabel(input) {
    // Try multiple methods to find the label
    
    // Method 1: for attribute
    if (input.id) {
      const label = document.querySelector(`label[for="${input.id}"]`);
      if (label) return label.textContent.trim();
    }
    
    // Method 2: parent label
    const parentLabel = input.closest('label');
    if (parentLabel) return parentLabel.textContent.trim();
    
    // Method 3: previous sibling
    let sibling = input.previousElementSibling;
    if (sibling && sibling.tagName === 'LABEL') {
      return sibling.textContent.trim();
    }
    
    // Method 4: look for nearby text elements
    const parent = input.parentElement;
    const textElements = parent.querySelectorAll('label, span, div, p');
    for (let el of textElements) {
      if (el !== input && el.textContent.trim().length > 0 && el.textContent.trim().length < 100) {
        return el.textContent.trim();
      }
    }
    
    return '';
  }
  
  getFieldContext(input) {
    const form = input.closest('form');
    const formTitle = form?.querySelector('h1, h2, h3, h4, h5, h6')?.textContent || '';
    const pageTitle = document.title;
    const label = this.getFieldLabel(input);
    
    return `Page: ${pageTitle}, Form: ${formTitle}, Label: ${label}`.substring(0, 200);
  }
  
  getStoredValue(fieldType) {
    const profile = this.userProfile;
    
    switch (fieldType) {
      case 'name': return profile.name || '';
      case 'email': return profile.email || '';
      case 'phone': return profile.phone || '';
      case 'address': return profile.address || '';
      case 'company': return profile.company || '';
      case 'position': return profile.position || '';
      case 'linkedin': return profile.linkedin || '';
      default: return '';
    }
  }
  
  shouldUseAI(fieldType) {
    // Use AI for fields that benefit from generated content
    return ['bio', 'message', 'general'].includes(fieldType);
  }
  
  getGenericValue(fieldType) {
    const genericValues = {
      bio: 'Experienced professional with a passion for excellence and continuous learning.',
      message: 'Thank you for your consideration. I look forward to hearing from you.',
      general: 'Please see my profile for details.',
      linkedin: 'https://linkedin.com/in/yourprofile'
    };
    
    return genericValues[fieldType] || '';
  }
  
  // Methods for popup communication
  countForms() {
    const forms = document.querySelectorAll('form');
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], textarea, input:not([type])');
    
    return {
      forms: forms.length,
      inputs: inputs.length,
      total: Math.max(forms.length, inputs.length > 0 ? 1 : 0)
    };
  }
  
  async fillAllForms() {
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], textarea, input:not([type])');
    let filledCount = 0;
    
    for (let input of inputs) {
      try {
        if (input.value.trim() === '') { // Only fill empty fields
          await this.fillField(input);
          filledCount++;
          // Small delay between fills
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      } catch (error) {
        this.log('❌ Error filling field:', error);
      }
    }
    
    return { filled: filledCount, total: inputs.length };
  }
  
  clearAllFields() {
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], textarea, input:not([type])');
    
    inputs.forEach(input => {
      this.setInputValue(input, '');
    });
    
    return { cleared: inputs.length };
  }
  
  observePageChanges() {
    const observer = new MutationObserver((mutations) => {
      let shouldRescan = false;
      
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.tagName === 'FORM' || node.tagName === 'INPUT' || node.tagName === 'TEXTAREA') {
              shouldRescan = true;
            } else if (node.querySelector && (node.querySelector('form') || node.querySelector('input') || node.querySelector('textarea'))) {
              shouldRescan = true;
            }
          }
        });
      });
      
      if (shouldRescan) {
        this.log('🔄 Page changed, rescanning forms...');
        setTimeout(() => this.scanForForms(), 500);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
}

// Message listener for popup communication
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📨 Content script received message:', request);
  
  if (!window.formFillerInstance) {
    console.log('⚠️ FormFiller instance not found, creating new one...');
    window.formFillerInstance = new FormFiller();
  }
  
  const filler = window.formFillerInstance;
  
  switch (request.action) {
    case 'countForms':
      const count = filler.countForms();
      console.log('📊 Form count:', count);
      sendResponse({ count: count.total });
      break;
      
    case 'fillAllForms':
      filler.fillAllForms()
        .then(result => {
          console.log('✅ Fill all forms result:', result);
          sendResponse({ success: true, result });
        })
        .catch(error => {
          console.error('❌ Fill all forms error:', error);
          sendResponse({ success: false, error: error.message });
        });
      return true; // Keep message channel open
      
    case 'clearAllFields':
      const clearResult = filler.clearAllFields();
      console.log('🗑️ Clear all fields result:', clearResult);
      sendResponse({ success: true, result: clearResult });
      break;
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Initialize the form filler when page loads
let formFillerInstance;

const initFormFiller = () => {
  console.log('🎯 Initializing FormFiller...');
  formFillerInstance = new FormFiller();
  window.formFillerInstance = formFillerInstance;
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFormFiller);
} else {
  initFormFiller();
}