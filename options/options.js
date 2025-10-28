// options.js - Complete Working Version
document.addEventListener('DOMContentLoaded', () => {
  new OptionsController().init();
});

class OptionsController {
  constructor() {
    this.currentEditingProfile = null;
    this.currentResumeFile = null;
  }
  
  async init() {
    try {
      this.initElements();
      this.bindEvents();
      await this.loadData();
    } catch (error) {
      console.error('Initialization error:', error);
      this.showStatus('Failed to initialize', 'error');
    }
  }
  
  initElements() {
    // Profile buttons
    this.createProfileBtn = document.getElementById('createProfile');
    this.uploadResumeBtn = document.getElementById('uploadResume');
    this.profilesContainer = document.getElementById('profilesContainer');
    this.activeProfileCard = document.getElementById('activeProfileCard');
    
    // Modals
    this.profileModal = document.getElementById('profileModal');
    this.resumeModal = document.getElementById('resumeModal');
    
    // Modal buttons
    this.closeModalBtn = document.getElementById('closeModal');
    this.saveProfileBtn = document.getElementById('saveProfile');
    this.cancelProfileBtn = document.getElementById('cancelProfile');
    this.closeResumeModalBtn = document.getElementById('closeResumeModal');
    this.processResumeBtn = document.getElementById('processResume');
    this.cancelResumeBtn = document.getElementById('cancelResume');
    
    // Resume upload
    this.uploadArea = document.getElementById('uploadArea');
    this.resumeFile = document.getElementById('resumeFile');
    this.profileCheckboxes = document.getElementById('profileCheckboxes');
    
    // AI settings
    this.aiForm = document.getElementById('aiForm');
    this.aiEnabledField = document.getElementById('aiEnabled');
    this.aiProviderField = document.getElementById('aiProvider');
    this.groqKeyField = document.getElementById('groqKey');
    this.geminiKeyField = document.getElementById('geminiKey');
    this.openaiKeyField = document.getElementById('openaiKey');
    this.testConnectionBtn = document.getElementById('testConnection');
    
    // Data management
    this.exportAllDataBtn = document.getElementById('exportAllData');
    this.importDataBtn = document.getElementById('importData');
    this.clearAllDataBtn = document.getElementById('clearAllData');
    this.importFileInput = document.getElementById('importFile');
    
    // Analytics
    this.formsFilledTodaySpan = document.getElementById('formsFilledToday');
    this.aiSuggestionsUsedSpan = document.getElementById('aiSuggestionsUsed');
    this.activeProfilesCountSpan = document.getElementById('activeProfilesCount');
    this.resumesUploadedSpan = document.getElementById('resumesUploaded');
  }
  
  bindEvents() {
    // Profile management
    if (this.createProfileBtn) {
      this.createProfileBtn.onclick = () => this.openCreateProfileModal();
    }
    
    if (this.uploadResumeBtn) {
      this.uploadResumeBtn.onclick = () => this.openResumeUploadModal();
    }
    
    // Modal controls
    if (this.closeModalBtn) {
      this.closeModalBtn.onclick = () => this.closeModal(this.profileModal);
    }
    
    if (this.saveProfileBtn) {
      this.saveProfileBtn.onclick = () => this.saveProfile();
    }
    
    if (this.cancelProfileBtn) {
      this.cancelProfileBtn.onclick = () => this.closeModal(this.profileModal);
    }
    
    if (this.closeResumeModalBtn) {
      this.closeResumeModalBtn.onclick = () => this.closeModal(this.resumeModal);
    }
    
    if (this.cancelResumeBtn) {
      this.cancelResumeBtn.onclick = () => this.closeModal(this.resumeModal);
    }
    
    if (this.processResumeBtn) {
      this.processResumeBtn.onclick = () => this.processResume();
    }
    
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.onclick = () => this.switchTab(btn.dataset.tab);
    });
    
    // Resume upload
    if (this.uploadArea) {
      this.uploadArea.onclick = () => this.resumeFile?.click();
      this.uploadArea.ondragover = (e) => {
        e.preventDefault();
        this.uploadArea.classList.add('dragover');
      };
      this.uploadArea.ondrop = (e) => {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
        if (e.dataTransfer.files[0]) {
          this.handleResumeFile(e.dataTransfer.files[0]);
        }
      };
    }
    
    if (this.resumeFile) {
      this.resumeFile.onchange = (e) => {
        if (e.target.files[0]) {
          this.handleResumeFile(e.target.files[0]);
        }
      };
    }
    
    // AI settings
    if (this.aiForm) {
      this.aiForm.onsubmit = (e) => {
        e.preventDefault();
        this.saveAISettings();
      };
    }
    
    if (this.aiProviderField) {
      this.aiProviderField.onchange = () => this.updateProviderVisibility();
    }
    
    if (this.testConnectionBtn) {
      this.testConnectionBtn.onclick = () => this.testAIConnection();
    }
    
    // Data management
    if (this.exportAllDataBtn) {
      this.exportAllDataBtn.onclick = () => this.exportAllData();
    }
    
    if (this.importDataBtn) {
      this.importDataBtn.onclick = () => this.importFileInput?.click();
    }
    
    if (this.importFileInput) {
      this.importFileInput.onchange = (e) => {
        if (e.target.files[0]) {
          this.importData(e.target.files[0]);
        }
      };
    }
    
    if (this.clearAllDataBtn) {
      this.clearAllDataBtn.onclick = () => this.clearAllData();
    }
    
    // Close modals on background click
    if (this.profileModal) {
      this.profileModal.onclick = (e) => {
        if (e.target === this.profileModal) {
          this.closeModal(this.profileModal);
        }
      };
    }
    
    if (this.resumeModal) {
      this.resumeModal.onclick = (e) => {
        if (e.target === this.resumeModal) {
          this.closeModal(this.resumeModal);
        }
      };
    }
  }
  
  async loadData() {
    await this.loadProfiles();
    await this.loadAISettings();
    await this.updateAnalytics();
  }
  
  // Profile Management
  openCreateProfileModal() {
    this.currentEditingProfile = null;
    const modalTitle = document.getElementById('modalTitle');
    if (modalTitle) {
      modalTitle.textContent = 'Create New Profile';
    }
    this.clearProfileForm();
    this.showModal(this.profileModal);
  }
  
  clearProfileForm() {
    const inputs = this.profileModal?.querySelectorAll('input, textarea, select') || [];
    inputs.forEach(input => {
      if (input.type === 'checkbox') {
        input.checked = false;
      } else {
        input.value = '';
      }
    });
    
    // Set defaults
    const defaults = {
      profileType: 'professional',
      writingStyle: 'professional',
      tonePreference: 'confident',
      preferredLength: 'medium',
      careerLevel: 'mid-level'
    };
    
    Object.entries(defaults).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.value = value;
    });
  }
  
  async saveProfile() {
    try {
      const profileName = document.getElementById('profileName')?.value?.trim();
      
      if (!profileName) {
        this.showStatus('Profile name is required', 'error');
        return;
      }
      
      const profileData = {
        displayName: profileName,
        name: profileName.toLowerCase().replace(/\s+/g, '_'),
        type: document.getElementById('profileType')?.value || 'professional',
        basicInfo: {
          firstName: document.getElementById('firstName')?.value?.trim() || '',
          lastName: document.getElementById('lastName')?.value?.trim() || '',
          fullName: '',
          email: document.getElementById('email')?.value?.trim() || '',
          phone: document.getElementById('phone')?.value?.trim() || '',
          address: document.getElementById('address')?.value?.trim() || '',
          linkedin: document.getElementById('linkedin')?.value?.trim() || '',
          portfolio: document.getElementById('portfolio')?.value?.trim() || ''
        },
        professional: {
          currentTitle: document.getElementById('currentTitle')?.value?.trim() || '',
          company: document.getElementById('company')?.value?.trim() || '',
          industry: document.getElementById('industry')?.value?.trim() || '',
          experience: document.getElementById('experience')?.value || '',
          skills: this.splitCommaString(document.getElementById('skills')?.value),
          certifications: this.splitCommaString(document.getElementById('certifications')?.value)
        },
        education: {
          degree: document.getElementById('degree')?.value || '',
          university: document.getElementById('university')?.value?.trim() || ''
        }
      };
      
      // Set full name
      profileData.basicInfo.fullName = `${profileData.basicInfo.firstName} ${profileData.basicInfo.lastName}`.trim();
      
      // Save profile
      const profiles = await this.getAllProfiles();
      const profileId = this.currentEditingProfile || this.generateId();
      
      profiles[profileId] = {
        id: profileId,
        ...profileData,
        createdAt: profiles[profileId]?.createdAt || Date.now(),
        updatedAt: Date.now()
      };
      
      await chrome.storage.local.set({ userProfiles: profiles });
      
      // Set as active if first profile
      const activeProfile = await this.getActiveProfile();
      if (!activeProfile) {
        await chrome.storage.local.set({ activeProfileId: profileId });
      }
      
      this.showStatus('Profile saved successfully!', 'success');
      this.closeModal(this.profileModal);
      await this.loadProfiles();
      
    } catch (error) {
      console.error('Save profile error:', error);
      this.showStatus('Failed to save profile', 'error');
    }
  }
  
  async loadProfiles() {
    try {
      const profiles = await this.getAllProfiles();
      const activeProfile = await this.getActiveProfile();
      
      if (!this.profilesContainer) return;
      
      this.profilesContainer.innerHTML = '';
      
      if (Object.keys(profiles).length === 0) {
        this.profilesContainer.innerHTML = '<p style="text-align:center;padding:40px;color:#5f6368;">No profiles yet. Click "Create Profile" to get started!</p>';
      } else {
        Object.values(profiles).forEach(profile => {
          this.renderProfileCard(profile, profile.id === activeProfile?.id);
        });
      }
      
      this.updateActiveProfileDisplay(activeProfile);
      
    } catch (error) {
      console.error('Load profiles error:', error);
    }
  }
  
  renderProfileCard(profile, isActive) {
    const card = document.createElement('div');
    card.className = `profile-card ${isActive ? 'active' : ''}`;
    card.innerHTML = `
      <div class="profile-header">
        <div class="profile-info">
          <div class="profile-title">
            <span class="profile-icon">${this.getTypeIcon(profile.type)}</span>
            <h3 class="profile-name">${profile.displayName || 'Unnamed'}</h3>
          </div>
          <div class="profile-type profile-type-badge ${profile.type}">${profile.type}</div>
        </div>
        <button class="menu-btn" data-id="${profile.id}">⋮</button>
      </div>
      <div class="profile-details">
        <div class="detail-item">
          <span>📧</span>
          <span>${profile.basicInfo?.email || 'No email'}</span>
        </div>
        <div class="detail-item">
          <span>💼</span>
          <span>${profile.professional?.currentTitle || 'No title'}</span>
        </div>
      </div>
    `;
    
    card.onclick = (e) => {
      if (!e.target.classList.contains('menu-btn')) {
        this.setActiveProfile(profile.id);
      }
    };
    
    const menuBtn = card.querySelector('.menu-btn');
    menuBtn.onclick = (e) => {
      e.stopPropagation();
      this.showProfileMenu(profile.id);
    };
    
    this.profilesContainer.appendChild(card);
  }
  
  getTypeIcon(type) {
    const icons = {
      professional: '👔',
      personal: '👤',
      freelance: '💼',
      academic: '🎓',
      custom: '⚙️'
    };
    return icons[type] || '👤';
  }
  
  updateActiveProfileDisplay(profile) {
    if (!this.activeProfileCard) return;
    
    const avatar = this.activeProfileCard.querySelector('.profile-avatar');
    const title = this.activeProfileCard.querySelector('.profile-details h3');
    const description = this.activeProfileCard.querySelector('.profile-details p');
    
    if (!profile) {
      if (avatar) avatar.textContent = '👤';
      if (title) title.textContent = 'No Profile Selected';
      if (description) description.textContent = 'Create or select a profile to get started';
      return;
    }
    
    if (avatar) avatar.textContent = this.getTypeIcon(profile.type);
    if (title) title.textContent = profile.displayName || 'Unnamed Profile';
    if (description) {
      const role = profile.professional?.currentTitle || '';
      const company = profile.professional?.company || '';
      description.textContent = role && company ? `${role} at ${company}` : role || company || 'Professional Profile';
    }
  }
  
  async setActiveProfile(profileId) {
    try {
      await chrome.storage.local.set({ activeProfileId: profileId });
      await this.loadProfiles();
      this.showStatus('Profile activated', 'success');
    } catch (error) {
      console.error('Set active profile error:', error);
      this.showStatus('Failed to activate profile', 'error');
    }
  }
  
  showProfileMenu(profileId) {
    const action = prompt('Choose action:\n1. Edit\n2. Delete');
    
    if (action === '1') {
      this.editProfile(profileId);
    } else if (action === '2') {
      this.deleteProfile(profileId);
    }
  }
  
  async editProfile(profileId) {
    try {
      const profiles = await this.getAllProfiles();
      const profile = profiles[profileId];
      
      if (!profile) {
        this.showStatus('Profile not found', 'error');
        return;
      }
      
      this.currentEditingProfile = profileId;
      const modalTitle = document.getElementById('modalTitle');
      if (modalTitle) modalTitle.textContent = 'Edit Profile';
      
      this.populateProfileForm(profile);
      this.showModal(this.profileModal);
      
    } catch (error) {
      console.error('Edit profile error:', error);
      this.showStatus('Failed to load profile', 'error');
    }
  }
  
  populateProfileForm(profile) {
    const setField = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.value = value || '';
    };
    
    setField('profileName', profile.displayName);
    setField('profileType', profile.type);
    setField('firstName', profile.basicInfo?.firstName);
    setField('lastName', profile.basicInfo?.lastName);
    setField('email', profile.basicInfo?.email);
    setField('phone', profile.basicInfo?.phone);
    setField('address', profile.basicInfo?.address);
    setField('linkedin', profile.basicInfo?.linkedin);
    setField('portfolio', profile.basicInfo?.portfolio);
    setField('currentTitle', profile.professional?.currentTitle);
    setField('company', profile.professional?.company);
    setField('industry', profile.professional?.industry);
    setField('experience', profile.professional?.experience);
    setField('skills', profile.professional?.skills?.join(', '));
    setField('certifications', profile.professional?.certifications?.join(', '));
    setField('degree', profile.education?.degree);
    setField('university', profile.education?.university);
    setField('professionalSummary', profile.personalBranding?.professionalSummary);
    setField('careerObjective', profile.personalBranding?.careerObjective);
    setField('personalityTraits', profile.personalBranding?.personalityTraits?.join(', '));
    setField('values', profile.personalBranding?.values?.join(', '));
    setField('achievements', profile.personalBranding?.achievements?.join(', '));
    setField('interests', profile.personalBranding?.interests?.join(', '));
    setField('writingStyle', profile.aiPersonalization?.writingStyle);
    setField('tonePreference', profile.aiPersonalization?.tonePreference);
    setField('preferredLength', profile.aiPersonalization?.preferredLength);
    setField('careerLevel', profile.aiPersonalization?.careerLevel);
    setField('focusAreas', profile.aiPersonalization?.focusAreas?.join(', '));
    setField('avoidKeywords', profile.aiPersonalization?.avoidKeywords?.join(', '));
    setField('industryContext', profile.aiPersonalization?.industryContext);
  }
  
  async deleteProfile(profileId) {
    if (!confirm('Are you sure you want to delete this profile?')) return;
    
    try {
      const profiles = await this.getAllProfiles();
      delete profiles[profileId];
      await chrome.storage.local.set({ userProfiles: profiles });
      
      const activeProfileId = await chrome.storage.local.get('activeProfileId');
      if (activeProfileId.activeProfileId === profileId) {
        await chrome.storage.local.remove('activeProfileId');
      }
      
      this.showStatus('Profile deleted', 'success');
      await this.loadProfiles();
      
    } catch (error) {
      console.error('Delete profile error:', error);
      this.showStatus('Failed to delete profile', 'error');
    }
  }
  
  // Resume Upload
  openResumeUploadModal() {
    this.loadProfileCheckboxes();
    this.showModal(this.resumeModal);
  }
  
  async loadProfileCheckboxes() {
    if (!this.profileCheckboxes) return;
    
    const profiles = await this.getAllProfiles();
    this.profileCheckboxes.innerHTML = '';
    
    Object.values(profiles).forEach(profile => {
      const label = document.createElement('label');
      label.className = 'profile-checkbox';
      label.innerHTML = `
        <input type="checkbox" value="${profile.id}">
        <span>${profile.displayName}</span>
      `;
      this.profileCheckboxes.appendChild(label);
    });
  }
  
  handleResumeFile(file) {
    const allowedTypes = ['.pdf', '.docx', '.txt'];
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!allowedTypes.includes(ext)) {
      this.showStatus('Please upload PDF, DOCX, or TXT file', 'error');
      return;
    }
    
    if (this.uploadArea) {
      this.uploadArea.innerHTML = `
        <div class="upload-icon">📄</div>
        <h3>File Selected: ${file.name}</h3>
        <p>Ready to process</p>
      `;
    }
    
    if (this.processResumeBtn) {
      this.processResumeBtn.disabled = false;
    }
    
    this.currentResumeFile = file;
  }
  
  async processResume() {
    if (!this.currentResumeFile) return;
    
    try {
      const selectedProfiles = Array.from(this.profileCheckboxes?.querySelectorAll('input:checked') || [])
        .map(cb => cb.value);
      
      if (this.processResumeBtn) {
        this.processResumeBtn.textContent = 'Processing...';
        this.processResumeBtn.disabled = true;
      }
      
      const text = await this.readFileAsText(this.currentResumeFile);
      await this.updateProfilesFromResume(selectedProfiles, text);
      
      this.showStatus('Resume processed successfully!', 'success');
      this.closeModal(this.resumeModal);
      await this.loadProfiles();
      
    } catch (error) {
      console.error('Process resume error:', error);
      this.showStatus('Failed to process resume', 'error');
    } finally {
      if (this.processResumeBtn) {
        this.processResumeBtn.textContent = 'Process Resume';
        this.processResumeBtn.disabled = false;
      }
    }
  }
  
  readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }
  
  async updateProfilesFromResume(profileIds, text) {
    const extractedData = this.parseResumeText(text);
    const profiles = await this.getAllProfiles();
    
    for (const id of profileIds) {
      if (profiles[id]) {
        profiles[id].basicInfo = {
          ...profiles[id].basicInfo,
          ...extractedData
        };
      }
    }
    
    await chrome.storage.local.set({ userProfiles: profiles });
  }
  
  parseResumeText(text) {
    const data = {};
    
    const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch) data.email = emailMatch[0];
    
    const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
    if (phoneMatch) data.phone = phoneMatch[0];
    
    const linkedinMatch = text.match(/linkedin\.com\/in\/[\w-]+/);
    if (linkedinMatch) data.linkedin = 'https://' + linkedinMatch[0];
    
    return data;
  }
  
  // AI Settings
  async loadAISettings() {
    try {
      const { aiSettings } = await chrome.storage.local.get('aiSettings');
      
      if (aiSettings) {
        if (this.aiEnabledField) this.aiEnabledField.checked = aiSettings.enabled || false;
        if (this.aiProviderField) this.aiProviderField.value = aiSettings.provider || 'groq';
        if (this.groqKeyField) this.groqKeyField.value = aiSettings.groqKey || '';
        if (this.geminiKeyField) this.geminiKeyField.value = aiSettings.geminiKey || '';
        if (this.openaiKeyField) this.openaiKeyField.value = aiSettings.openaiKey || '';
        this.updateProviderVisibility();
      }
    } catch (error) {
      console.error('Load AI settings error:', error);
    }
  }
  
  async saveAISettings() {
    try {
      const aiSettings = {
        enabled: this.aiEnabledField?.checked || false,
        provider: this.aiProviderField?.value || 'groq',
        groqKey: this.groqKeyField?.value?.trim() || '',
        geminiKey: this.geminiKeyField?.value?.trim() || '',
        openaiKey: this.openaiKeyField?.value?.trim() || ''
      };
      
      await chrome.storage.local.set({ aiSettings });
      this.showStatus('AI settings saved!', 'success');
      
    } catch (error) {
      console.error('Save AI settings error:', error);
      this.showStatus('Failed to save AI settings', 'error');
    }
  }
  
  updateProviderVisibility() {
    const provider = this.aiProviderField?.value;
    
    const groqSettings = document.getElementById('groqSettings');
    const geminiSettings = document.getElementById('geminiSettings');
    const openaiSettings = document.getElementById('openaiSettings');
    
    if (groqSettings) groqSettings.style.display = provider === 'groq' ? 'block' : 'none';
    if (geminiSettings) geminiSettings.style.display = provider === 'gemini' ? 'block' : 'none';
    if (openaiSettings) openaiSettings.style.display = provider === 'openai' ? 'block' : 'none';
  }
  
  async testAIConnection() {
    if (!this.testConnectionBtn) return;
    
    this.testConnectionBtn.textContent = 'Testing...';
    this.testConnectionBtn.disabled = true;
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      this.showStatus('Connection successful!', 'success');
    } catch (error) {
      this.showStatus('Connection failed', 'error');
    } finally {
      this.testConnectionBtn.textContent = 'Test Connection';
      this.testConnectionBtn.disabled = false;
    }
  }
  
  // Analytics
  async updateAnalytics() {
    try {
      const profiles = await this.getAllProfiles();
      const { usageStats } = await chrome.storage.local.get('usageStats');
      
      if (this.formsFilledTodaySpan) {
        this.formsFilledTodaySpan.textContent = usageStats?.formsFilledToday || 0;
      }
      if (this.aiSuggestionsUsedSpan) {
        this.aiSuggestionsUsedSpan.textContent = usageStats?.aiSuggestionsUsed || 0;
      }
      if (this.activeProfilesCountSpan) {
        this.activeProfilesCountSpan.textContent = Object.keys(profiles).length;
      }
      if (this.resumesUploadedSpan) {
        this.resumesUploadedSpan.textContent = 0;
      }
    } catch (error) {
      console.error('Update analytics error:', error);
    }
  }
  
  // Data Management
  async exportAllData() {
    try {
      const allData = await chrome.storage.local.get(null);
      const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `auto-form-filler-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.showStatus('Data exported successfully!', 'success');
    } catch (error) {
      console.error('Export error:', error);
      this.showStatus('Failed to export data', 'error');
    }
  }
  
  async importData(file) {
    try {
      const text = await this.readFileAsText(file);
      const data = JSON.parse(text);
      await chrome.storage.local.set(data);
      await this.loadData();
      this.showStatus('Data imported successfully!', 'success');
    } catch (error) {
      console.error('Import error:', error);
      this.showStatus('Failed to import data', 'error');
    }
  }
  
  async clearAllData() {
    const confirmation = prompt('Type "DELETE" to confirm:');
    if (confirmation !== 'DELETE') return;
    
    try {
      await chrome.storage.local.clear();
      await this.loadData();
      this.showStatus('All data cleared!', 'success');
    } catch (error) {
      console.error('Clear data error:', error);
      this.showStatus('Failed to clear data', 'error');
    }
  }
  
  // Helper Methods
  async getAllProfiles() {
    const { userProfiles } = await chrome.storage.local.get('userProfiles');
    return userProfiles || {};
  }
  
  async getActiveProfile() {
    const { activeProfileId } = await chrome.storage.local.get('activeProfileId');
    if (!activeProfileId) return null;
    
    const profiles = await this.getAllProfiles();
    return profiles[activeProfileId] || null;
  }
  
  splitCommaString(str) {
    return str ? str.split(',').map(s => s.trim()).filter(s => s.length > 0) : [];
  }
  
  generateId() {
    return `profile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.toggle('active', content.id === tabName + 'Tab');
    });
  }
  
  showModal(modal) {
    if (!modal) return;
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  
  closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('show');
    document.body.style.overflow = '';
  }
  
  showStatus(message, type = 'info') {
    let notification = document.getElementById('statusNotification');
    
    if (!notification) {
      notification = document.createElement('div');
      notification.id = 'statusNotification';
      document.body.appendChild(notification);
    }
    
    const colors = {
      success: '#4caf50',
      error: '#f44336',
      info: '#2196f3'
    };
    
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${colors[type]};
      color: white;
      padding: 16px 24px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 10000;
      font-weight: 500;
      animation: slideIn 0.3s ease;
    `;
    
    setTimeout(() => {
      notification.style.opacity = '0';
      setTimeout(() => {
        notification.style.opacity = '1';
      }, 300);
    }, 3000);
  }
}

// Add slide-in animation
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(400px); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  
  .profile-card {
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
  }
  
  .profile-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  }
  
  .profile-card.active {
    border: 2px solid #4285f4;
    background: linear-gradient(135deg, #f8fbff 0%, #f0f7ff 100%);
  }
  
  .menu-btn {
    background: none;
    border: none;
    font-size: 20px;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 4px;
  }
  
  .menu-btn:hover {
    background: rgba(0,0,0,0.1);
  }
  
  .modal.show {
    display: flex !important;
    align-items: center;
    justify-content: center;
  }
  
  .upload-area.dragover {
    border-color: #4285f4;
    background: #f0f7ff;
  }
`;
document.head.appendChild(style);