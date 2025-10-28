// enhanced-content.js - Multi-Profile Content Script
console.log('🚀 Enhanced Auto Form Filler content script loaded');

class EnhancedFormFiller {
  constructor() {
    this.activeProfile = null;
    this.allProfiles = {};
    this.debugMode = true;
    this.profileSwitcher = null;
    this.init();
  }
  
  async init() {
    this.log('🎯 Initializing Enhanced FormFiller');
    
    // Load active profile and all profiles
    await this.loadProfileData();
    
    // Wait for page to load
    setTimeout(() => {
      this.scanForForms();
      this.observePageChanges();
      this.createProfileSwitcher();
    }, 1000);
  }
  
  log(message, data = null) {
    if (this.debugMode) {
      console.log(`[EnhancedFormFiller] ${message}`, data || '');
    }
  }
  
  async loadProfileData() {
    try {
      // Get active profile (enhanced format)
      const activeProfile = await this.getActiveProfile();
      this.activeProfile = activeProfile;
      
      // Get all profiles for profile switcher
      const allProfilesData = await this.getAllProfiles();
      this.allProfiles = allProfilesData;
      
      this.log('📋 Profile data loaded:', {
        activeProfile: this.activeProfile?.displayName || 'None',
        totalProfiles: Object.keys(this.allProfiles).length
      });
      
    } catch (error) {
      this.log('❌ Failed to load profile data:', error);
      
      // Fallback to legacy format
      await this.loadLegacyProfile();
    }
  }
  
  async getActiveProfile() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getActiveProfile' }, (response) => {
        if (chrome.runtime.lastError) {
          this.log('❌ Error getting active profile:', chrome.runtime.lastError);
          resolve(null);
        } else {
          resolve(response);
        }
      });
    });
  }
  
  async getAllProfiles() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'debugStorage' }, (allData) => {
        if (chrome.runtime.lastError) {
          this.log('❌ Error getting all profiles:', chrome.runtime.lastError);
          resolve({});
        } else {
          resolve(allData.userProfiles || {});
        }
      });
    });
  }
  
  async loadLegacyProfile() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getProfile' }, (response) => {
        if (chrome.runtime.lastError) {
          this.log('❌ Error getting legacy profile:', chrome.runtime.lastError);
          resolve();
        } else {
          // Convert legacy format to enhanced format
          this.activeProfile = {
            displayName: 'Legacy Profile',
            basicInfo: {
              fullName: response.name || '',
              email: response.email || '',
              phone: response.phone || '',
              address: response.address || '',
              linkedin: response.linkedin || ''
            },
            professional: {
              company: response.company || '',
              currentTitle: response.position || ''
            }
          };
          resolve();
        }
      });
    });
  }
  
  scanForForms() {
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input[type="url"], textarea, input:not([type])');
    this.log(`🔍 Found ${inputs.length} fillable inputs`);
    
    inputs.forEach((input, index) => {
      const fieldType = this.detectFieldType(input);
      const isProfile = this.isBasicProfileField(fieldType);
      const isAI = this.shouldUseAI(fieldType);
      
      this.log(`📝 Input ${index + 1}:`, {
        element: input.tagName.toLowerCase(),
        type: input.type || 'text',
        name: input.name,
        placeholder: input.placeholder,
        detectedAs: fieldType,
        isProfile: isProfile,
        isAI: isAI,
        hasActiveProfile: !!this.activeProfile
      });
      
      this.addEnhancedAutoFillButton(input);
    });
  }
  
  addEnhancedAutoFillButton(input) {
    if (input.type === 'hidden' || 
        input.type === 'submit' || 
        input.type === 'button' ||
        input.type === 'checkbox' ||
        input.type === 'radio' ||
        input.style.display === 'none' ||
        input.parentElement.querySelector('.enhanced-auto-fill-btn')) {
      return;
    }
    
    const fieldType = this.detectFieldType(input);
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'enhanced-auto-fill-container';
    
    // Main fill button
    const button = document.createElement('button');
    button.className = 'enhanced-auto-fill-btn';
    button.innerHTML = this.getButtonIcon(fieldType);
    button.title = this.getButtonTitle(fieldType);
    button.type = 'button';
    
    // Style the container and button
    buttonContainer.style.cssText = `
      position: absolute !important;
      right: 8px !important;
      top: 50% !important;
      transform: translateY(-50%) !important;
      display: none !important;
      z-index: 10000 !important;
      gap: 4px !important;
    `;
    
    button.style.cssText = `
      background: ${this.getButtonColor(fieldType)} !important;
      color: white !important;
      border: none !important;
      border-radius: 6px !important;
      width: 32px !important;
      height: 28px !important;
      font-size: 14px !important;
      cursor: pointer !important;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2) !important;
      transition: all 0.2s ease !important;
    `;
    
    // Add profile indicator if multiple profiles exist
    if (Object.keys(this.allProfiles).length > 1 && this.activeProfile) {
      const profileIndicator = document.createElement('div');
      profileIndicator.className = 'profile-indicator';
      profileIndicator.textContent = this.activeProfile.displayName?.charAt(0) || 'P';
      profileIndicator.title = `Active: ${this.activeProfile.displayName}`;
      profileIndicator.style.cssText = `
        background: #34a853 !important;
        color: white !important;
        border-radius: 50% !important;
        width: 16px !important;
        height: 16px !important;
        font-size: 10px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-weight: bold !important;
        position: absolute !important;
        top: -6px !important;
        right: -6px !important;
      `;
      button.appendChild(profileIndicator);
    }
    
    buttonContainer.appendChild(button);
    
    // Position container
    const parent = input.parentElement;
    const parentStyle = window.getComputedStyle(parent);
    if (parentStyle.position === 'static') {
      parent.style.position = 'relative';
    }
    
    // Show/hide functionality
    const showContainer = () => {
      buttonContainer.style.display = 'flex';
    };
    
    const hideContainer = () => {
      setTimeout(() => {
        buttonContainer.style.display = 'none';
      }, 200);
    };
    
    // Event listeners
    input.addEventListener('focus', showContainer);
    input.addEventListener('mouseenter', showContainer);
    input.addEventListener('blur', hideContainer);
    input.addEventListener('mouseleave', hideContainer);
    
    buttonContainer.addEventListener('mouseenter', () => {
      buttonContainer.style.display = 'flex';
    });
    
    // Button click handler
    button.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      this.log('🖱️ Enhanced button clicked:', {
        fieldType: fieldType,
        activeProfile: this.activeProfile?.displayName
      });
      
      await this.fillFieldEnhanced(input, fieldType);
    });
    
    // Right-click for profile menu (if multiple profiles)
    if (Object.keys(this.allProfiles).length > 1) {
      button.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.showProfileMenu(input, fieldType, e);
      });
    }
    
    parent.appendChild(buttonContainer);
  }
  
  getButtonIcon(fieldType) {
    const icons = {
      name: '👤',
      email: '📧',
      phone: '📱',
      company: '🏢',
      position: '💼',
      address: '🏠',
      linkedin: '💼',
      bio: '🤖',
      message: '💬',
      reason: '💭',
      experience: '⭐',
      objective: '🎯'
    };
    
    return icons[fieldType] || '🤖';
  }
  
  getButtonColor(fieldType) {
    if (this.isBasicProfileField(fieldType)) {
      return '#1a73e8'; // Blue for profile fields
    } else if (this.shouldUseAI(fieldType)) {
      return '#9c27b0'; // Purple for AI fields
    }
    return '#5f6368'; // Gray for general
  }
  
  getButtonTitle(fieldType) {
    if (this.isBasicProfileField(fieldType)) {
      return `Fill with profile ${fieldType} • Right-click for more options`;
    } else if (this.shouldUseAI(fieldType)) {
      return `Generate AI ${fieldType} • Personalized for ${this.activeProfile?.displayName || 'current profile'}`;
    }
    return 'Auto-fill field';
  }
  
  async fillFieldEnhanced(input, fieldType) {
    const button = input.parentElement.querySelector('.enhanced-auto-fill-btn');
    
    // Visual feedback
    button.innerHTML = '⏳';
    button.style.background = '#ff9800';
    
    try {
      if (this.isBasicProfileField(fieldType)) {
        await this.fillWithProfileData(input, fieldType);
      } else if (this.shouldUseAI(fieldType)) {
        await this.fillWithPersonalizedAI(input, fieldType);
      } else {
        await this.fillWithGenericContent(input, fieldType);
      }
      
      // Success feedback
      button.innerHTML = '✅';
      button.style.background = '#4caf50';
      
      // Update usage stats
      chrome.runtime.sendMessage({
        action: 'updateUsageStats',
        type: 'form',
        count: 1,
        profileId: this.activeProfile?.id
      });
      
      setTimeout(() => {
        button.innerHTML = this.getButtonIcon(fieldType);
        button.style.background = this.getButtonColor(fieldType);
      }, 1500);
      
    } catch (error) {
      this.log('❌ Enhanced fill error:', error);
      
      button.innerHTML = '❌';
      button.style.background = '#f44336';
      
      setTimeout(() => {
        button.innerHTML = this.getButtonIcon(fieldType);
        button.style.background = this.getButtonColor(fieldType);
      }, 1500);
    }
  }
  
  async fillWithProfileData(input, fieldType) {
    if (!this.activeProfile) {
      throw new Error('No active profile found. Please create a profile in settings.');
    }
    
    const value = this.getProfileValue(fieldType);
    
    if (!value || !value.trim()) {
      throw new Error(`No ${fieldType} found in active profile. Please update your profile.`);
    }
    
    this.setInputValue(input, value);
    this.log(`✅ Filled ${fieldType} with profile data:`, value);
  }
  
  async fillWithPersonalizedAI(input, fieldType) {
    const context = this.getFieldContext(input);
    
    try {
      const response = await this.requestPersonalizedAI(fieldType, context);
      
      if (response.suggestion) {
        this.setInputValue(input, response.suggestion);
        
        if (response.personalized) {
          this.log(`✨ Filled ${fieldType} with personalized AI from ${response.profileUsed}:`, response.suggestion.substring(0, 50) + '...');
        } else {
          this.log(`🤖 Filled ${fieldType} with generic AI:`, response.suggestion.substring(0, 50) + '...');
        }
        
        // Update AI usage stats
        chrome.runtime.sendMessage({
          action: 'updateUsageStats',
          type: 'ai',
          profileId: this.activeProfile?.id
        });
        
      } else {
        throw new Error('No AI suggestion received');
      }
      
    } catch (error) {
      this.log('🚫 Personalized AI failed, using fallback:', error.message);
      
      // Fallback to generic AI content
      const fallbackValue = this.getGenericValue(fieldType);
      this.setInputValue(input, fallbackValue);
    }
  }
  
  async requestPersonalizedAI(fieldType, context) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({
        action: 'generatePersonalizedSuggestion',
        fieldType: fieldType,
        context: context,
        profileId: this.activeProfile?.id
      }, (response) => {
        if (chrome.runtime.lastError) {
          resolve({ error: chrome.runtime.lastError.message });
        } else {
          resolve(response || { error: 'No response received' });
        }
      });
    });
  }
  
  async fillWithGenericContent(input, fieldType) {
    const genericValue = this.getGenericValue(fieldType);
    this.setInputValue(input, genericValue);
    this.log(`📝 Filled ${fieldType} with generic content`);
  }
  
  getProfileValue(fieldType) {
    if (!this.activeProfile) return '';
    
    const profile = this.activeProfile;
    
    switch (fieldType) {
      case 'name':
        return profile.basicInfo?.fullName || 
               `${profile.basicInfo?.firstName || ''} ${profile.basicInfo?.lastName || ''}`.trim() ||
               profile.basicInfo?.firstName || '';
      case 'email':
        return profile.basicInfo?.email || '';
      case 'phone':
        return profile.basicInfo?.phone || '';
      case 'address':
        return profile.basicInfo?.address || '';
      case 'company':
        return profile.professional?.company || '';
      case 'position':
        return profile.professional?.currentTitle || '';
      case 'linkedin':
        return profile.basicInfo?.linkedin || '';
      default:
        return '';
    }
  }
  
  showProfileMenu(input, fieldType, event) {
    // Simple profile switching menu
    const profiles = Object.values(this.allProfiles);
    if (profiles.length <= 1) return;
    
    const menu = document.createElement('div');
    menu.className = 'profile-context-menu';
    menu.style.cssText = `
      position: fixed !important;
      left: ${event.clientX}px !important;
      top: ${event.clientY}px !important;
      background: white !important;
      border-radius: 8px !important;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3) !important;
      z-index: 10001 !important;
      padding: 8px 0 !important;
      min-width: 200px !important;
      border: 1px solid #e0e0e0 !important;
    `;
    
    profiles.forEach(profile => {
      const item = document.createElement('div');
      item.className = 'profile-menu-item';
      item.innerHTML = `
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 16px;">${profile.icon || '👤'}</span>
          <div>
            <div style="font-weight: 500;">${profile.displayName}</div>
            <div style="font-size: 12px; color: #5f6368;">${profile.type}</div>
          </div>
          ${profile.id === this.activeProfile?.id ? '<span style="color: #34a853;">✓</span>' : ''}
        </div>
      `;
      
      item.style.cssText = `
        padding: 12px 16px !important;
        cursor: pointer !important;
        transition: background 0.2s !important;
      `;
      
      item.addEventListener('mouseenter', () => {
        item.style.background = '#f1f3f4';
      });
      
      item.addEventListener('mouseleave', () => {
        item.style.background = 'white';
      });
      
      item.addEventListener('click', async () => {
        await this.switchProfileAndFill(profile.id, input, fieldType);
        menu.remove();
      });
      
      menu.appendChild(item);
    });
    
    // Close menu when clicking elsewhere
    const closeMenu = (e) => {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    };
    
    document.body.appendChild(menu);
    setTimeout(() => document.addEventListener('click', closeMenu), 100);
  }
  
  async switchProfileAndFill(profileId, input, fieldType) {
    try {
      // Switch active profile
      await this.switchActiveProfile(profileId);
      
      // Reload profile data
      await this.loadProfileData();
      
      // Fill the field with new profile
      await this.fillFieldEnhanced(input, fieldType);
      
      // Update all buttons to reflect new profile
      this.updateAllButtonIndicators();
      
      this.log(`🔄 Switched to profile and filled field:`, this.activeProfile?.displayName);
      
    } catch (error) {
      this.log('❌ Profile switch failed:', error);
    }
  }
  
  async switchActiveProfile(profileId) {
    return new Promise((resolve, reject) => {
      // This would need to be implemented in the background script
      chrome.runtime.sendMessage({
        action: 'setActiveProfile',
        profileId: profileId
      }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response.success) {
          resolve();
        } else {
          reject(new Error('Failed to switch profile'));
        }
      });
    });
  }
  
  updateAllButtonIndicators() {
    const indicators = document.querySelectorAll('.profile-indicator');
    indicators.forEach(indicator => {
      indicator.textContent = this.activeProfile?.displayName?.charAt(0) || 'P';
      indicator.title = `Active: ${this.activeProfile?.displayName}`;
    });
  }
  
  createProfileSwitcher() {
    if (Object.keys(this.allProfiles).length <= 1) return;
    
    // Create floating profile switcher
    const switcher = document.createElement('div');
    switcher.className = 'profile-switcher-fab';
    switcher.innerHTML = `
      <div class="switcher-icon">${this.activeProfile?.icon || '👤'}</div>
      <div class="switcher-text">${this.activeProfile?.displayName || 'Profile'}</div>
    `;
    
    switcher.style.cssText = `
      position: fixed !important;
      bottom: 20px !important;
      right: 20px !important;
      background: linear-gradient(135deg, #1a73e8 0%, #4285f4 100%) !important;
      color: white !important;
      border-radius: 28px !important;
      padding: 8px 16px !important;
      cursor: pointer !important;
      box-shadow: 0 4px 16px rgba(26, 115, 232, 0.3) !important;
      z-index: 9999 !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      font-size: 14px !important;
      font-weight: 500 !important;
      transition: all 0.3s ease !important;
      max-width: 200px !important;
      border: none !important;
    `;
    
    switcher.addEventListener('mouseenter', () => {
      switcher.style.transform = 'translateY(-2px)';
      switcher.style.boxShadow = '0 6px 20px rgba(26, 115, 232, 0.4)';
    });
    
    switcher.addEventListener('mouseleave', () => {
      switcher.style.transform = 'translateY(0)';
      switcher.style.boxShadow = '0 4px 16px rgba(26, 115, 232, 0.3)';
    });
    
    switcher.addEventListener('click', (e) => {
      this.showProfileSwitcherMenu(e);
    });
    
    document.body.appendChild(switcher);
    this.profileSwitcher = switcher;
    
    // Auto-hide after 5 seconds of no form interaction
    this.scheduleProfileSwitcherHide();
  }
  
  showProfileSwitcherMenu(event) {
    const profiles = Object.values(this.allProfiles);
    
    const menu = document.createElement('div');
    menu.className = 'profile-switcher-menu';
    menu.style.cssText = `
      position: fixed !important;
      right: 20px !important;
      bottom: 80px !important;
      background: white !important;
      border-radius: 12px !important;
      box-shadow: 0 8px 32px rgba(0,0,0,0.24) !important;
      z-index: 10000 !important;
      padding: 12px !important;
      min-width: 250px !important;
      border: 1px solid #e0e0e0 !important;
      animation: slideUp 0.2s ease-out !important;
    `;
    
    // Add animation keyframes
    if (!document.getElementById('profileMenuStyles')) {
      const style = document.createElement('style');
      style.id = 'profileMenuStyles';
      style.textContent = `
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `;
      document.head.appendChild(style);
    }
    
    const header = document.createElement('div');
    header.innerHTML = `
      <div style="font-weight: 600; color: #202124; margin-bottom: 8px; font-size: 14px;">
        Switch Profile
      </div>
    `;
    menu.appendChild(header);
    
    profiles.forEach(profile => {
      const item = document.createElement('div');
      item.className = 'profile-switcher-item';
      item.innerHTML = `
        <div style="display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: 8px; cursor: pointer; transition: background 0.2s;">
          <div style="font-size: 20px;">${profile.icon || '👤'}</div>
          <div style="flex: 1;">
            <div style="font-weight: 500; font-size: 14px;">${profile.displayName}</div>
            <div style="font-size: 12px; color: #5f6368;">${profile.professional?.currentTitle || profile.type}</div>
          </div>
          ${profile.id === this.activeProfile?.id ? 
            '<div style="color: #34a853; font-size: 16px;">✓</div>' : 
            '<div style="width: 16px;"></div>'
          }
        </div>
      `;
      
      const itemDiv = item.querySelector('div');
      itemDiv.addEventListener('mouseenter', () => {
        itemDiv.style.background = '#f1f3f4';
      });
      
      itemDiv.addEventListener('mouseleave', () => {
        itemDiv.style.background = 'transparent';
      });
      
      item.addEventListener('click', async () => {
        if (profile.id !== this.activeProfile?.id) {
          await this.switchActiveProfile(profile.id);
          await this.loadProfileData();
          this.updateProfileSwitcher();
          this.updateAllButtonIndicators();
          
          this.log(`🔄 Switched to profile:`, profile.displayName);
        }
        menu.remove();
      });
      
      menu.appendChild(item);
    });
    
    // Close menu when clicking elsewhere
    const closeMenu = (e) => {
      if (!menu.contains(e.target) && !this.profileSwitcher.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    };
    
    document.body.appendChild(menu);
    setTimeout(() => document.addEventListener('click', closeMenu), 100);
  }
  
  updateProfileSwitcher() {
    if (this.profileSwitcher) {
      this.profileSwitcher.innerHTML = `
        <div class="switcher-icon">${this.activeProfile?.icon || '👤'}</div>
        <div class="switcher-text">${this.activeProfile?.displayName || 'Profile'}</div>
      `;
    }
  }
  
  scheduleProfileSwitcherHide() {
    // Hide profile switcher after 10 seconds of inactivity
    setTimeout(() => {
      if (this.profileSwitcher && !this.profileSwitcher.matches(':hover')) {
        this.profileSwitcher.style.opacity = '0.6';
        this.profileSwitcher.style.transform = 'scale(0.9)';
      }
    }, 10000);
  }
  
  // Enhanced field detection (same as before but with better logging)
  detectFieldType(input) {
    const name = (input.name || '').toLowerCase();
    const placeholder = (input.placeholder || '').toLowerCase();
    const id = (input.id || '').toLowerCase(); 
    const label = this.getFieldLabel(input)?.toLowerCase() || '';
    const tagName = input.tagName.toLowerCase();
    const inputType = (input.type || 'text').toLowerCase();
    
    const allText = `${name} ${placeholder} ${id} ${label}`;
    
    // Input type-based detection
    if (inputType === 'email') return 'email';
    if (inputType === 'tel') return 'phone';
    if (inputType === 'url') return 'linkedin';
    
    // Exact keyword matching
    if (this.containsExactKeyword(allText, ['email', 'e-mail', 'mail'])) return 'email';
    if (this.containsExactKeyword(allText, ['phone', 'mobile', 'tel', 'telephone'])) return 'phone';
    
    // Bio detection (before name)
    if (this.isBioField(allText, tagName)) return 'bio';
    
    // Name detection  
    if (this.isNameField(allText) && !this.isBioField(allText, tagName)) return 'name';
    
    // Other AI fields
    if (this.isMessageField(allText)) return 'message';
    if (this.isReasonField(allText)) return 'reason';
    
    // Other profile fields
    if (this.containsExactKeyword(allText, ['company', 'organization', 'employer'])) return 'company';
    if (this.containsExactKeyword(allText, ['position', 'job title', 'title', 'role'])) return 'position';
    if (this.containsExactKeyword(allText, ['address', 'street', 'location'])) return 'address';
    if (this.containsExactKeyword(allText, ['linkedin', 'profile url'])) return 'linkedin';
    
    // Experience and descriptions
    if (this.containsExactKeyword(allText, ['experience', 'background'])) return 'experience';
    if (this.containsExactKeyword(allText, ['description', 'describe'])) return 'description';
    if (this.containsExactKeyword(allText, ['objective', 'goal'])) return 'objective';
    
    // Textarea fallback
    if (tagName === 'textarea' && allText.length > 5) return 'general_ai';
    
    return 'general';
  }
  
  containsExactKeyword(text, keywords) {
    return keywords.some(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      return regex.test(text);
    });
  }
  
  isBioField(text, tagName) {
    const bioKeywords = [
      'bio', 'about', 'about me', 'about yourself', 'profile',
      'introduction', 'summary', 'tell us about', 'describe yourself'
    ];
    return this.containsExactKeyword(text, bioKeywords);
  }
  
  isNameField(text) {
    const nameKeywords = ['full name', 'fullname', 'first name', 'last name', 'your name'];
    return this.containsExactKeyword(text, nameKeywords) ||
           (text.includes('name') && !text.includes('username') && !text.includes('company'));
  }
  
  isMessageField(text) {
    const messageKeywords = ['message', 'comment', 'note', 'remarks', 'feedback'];
    return this.containsExactKeyword(text, messageKeywords);
  }
  
  isReasonField(text) {
    const reasonKeywords = ['reason', 'why', 'motivation', 'interested', 'purpose'];
    return this.containsExactKeyword(text, reasonKeywords);
  }
  
  isBasicProfileField(fieldType) {
    const basicFields = ['name', 'email', 'phone', 'address', 'company', 'position', 'linkedin'];
    return basicFields.includes(fieldType);
  }
  
  shouldUseAI(fieldType) {
    const aiFields = ['bio', 'message', 'reason', 'experience', 'description', 'objective', 'general_ai'];
    return aiFields.includes(fieldType);
  }
  
  getFieldLabel(input) {
    if (input.id) {
      const label = document.querySelector(`label[for="${input.id}"]`);
      if (label) return label.textContent.trim();
    }
    
    const parentLabel = input.closest('label');
    if (parentLabel) return parentLabel.textContent.trim();
    
    return '';
  }
  
  getFieldContext(input) {
    const pageTitle = document.title;
    const label = this.getFieldLabel(input);
    const fieldType = this.detectFieldType(input);
    
    return `Page: ${pageTitle}, Label: ${label}, Field: ${fieldType}`.substring(0, 200);
  }
  
  getGenericValue(fieldType) {
    const genericValues = {
      bio: 'I am a dedicated professional with a passion for excellence and continuous learning.',
      message: 'Thank you for your consideration. I look forward to hearing from you.',
      reason: 'I am genuinely interested in this opportunity because it aligns with my professional goals.',
      experience: 'I have gained valuable experience through various projects and roles.',
      description: 'This represents an innovative approach with creative solutions.',
      objective: 'My goal is to contribute meaningfully while continuing to develop professionally.',
      general: 'Please see my profile for additional details.'
    };
    
    return genericValues[fieldType] || genericValues.general;
  }
  
  setInputValue(input, value) {
    input.focus();
    input.value = '';
    input.value = value;
    
    // Trigger events
    const events = ['input', 'change', 'keyup', 'blur'];
    events.forEach(eventType => {
      const event = new Event(eventType, { bubbles: true });
      input.dispatchEvent(event);
    });
    
    // React compatibility
    try {
      const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      descriptor.set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (e) {
      // Ignore
    }
  }
  
  // Communication methods for popup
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
        if (input.value.trim() === '' && input.type !== 'hidden') {
          const fieldType = this.detectFieldType(input);
          await this.fillFieldEnhanced(input, fieldType);
          filledCount++;
          await new Promise(resolve => setTimeout(resolve, 300));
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
      if (input.type !== 'hidden') {
        this.setInputValue(input, '');
      }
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
        this.log('🔄 Page changed, rescanning...');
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
  if (!window.enhancedFormFillerInstance) {
    window.enhancedFormFillerInstance = new EnhancedFormFiller();
  }
  
  const filler = window.enhancedFormFillerInstance;
  
  switch (request.action) {
    case 'countForms':
      const count = filler.countForms();
      sendResponse({ count: count.total });
      break;
      
    case 'fillAllForms':
      filler.fillAllForms()
        .then(result => sendResponse({ success: true, result }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
      
    case 'clearAllFields':
      const clearResult = filler.clearAllFields();
      sendResponse({ success: true, result: clearResult });
      break;
      
    case 'quickFill':
      // Quick fill for context menu
      const targetElement = document.getElementById(request.elementId);
      if (targetElement) {
        const fieldType = filler.detectFieldType(targetElement);
        filler.fillFieldEnhanced(targetElement, fieldType);
      }
      sendResponse({ success: true });
      break;
      
    case 'switchProfile':
      filler.switchActiveProfile(request.profileId)
        .then(() => filler.loadProfileData())
        .then(() => {
          filler.updateProfileSwitcher();
          filler.updateAllButtonIndicators();
          sendResponse({ success: true });
        })
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Initialize enhanced form filler
const initEnhancedFormFiller = () => {
  console.log('🎯 Initializing Enhanced FormFiller...');
  window.enhancedFormFillerInstance = new EnhancedFormFiller();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initEnhancedFormFiller);
} else {
  initEnhancedFormFiller();
}

console.log('✅ Enhanced Content Script loaded with multi-profile support');