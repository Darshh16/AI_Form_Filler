// utils/enhanced-storage.js - Multiple Profiles & Resume System
class EnhancedStorageManager {
  constructor() {
    this.defaultProfileStructure = {
      id: '',
      name: '',
      displayName: '',
      isActive: false,
      type: 'personal', // 'personal', 'professional', 'freelance', 'academic', 'custom'
      icon: '👤',
      basicInfo: {
        firstName: '',
        lastName: '',
        fullName: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        country: '',
        zipCode: '',
        dateOfBirth: '',
        nationality: '',
        linkedin: '',
        github: '',
        portfolio: '',
        website: ''
      },
      professional: {
        currentTitle: '',
        company: '',
        industry: '',
        experience: '',
        skills: [],
        certifications: [],
        languages: [],
        workPreferences: {
          remoteWork: false,
          fullTime: true,
          partTime: false,
          freelance: false,
          startDate: ''
        }
      },
      education: {
        degree: '',
        major: '',
        university: '',
        graduationYear: '',
        gpa: '',
        additionalEducation: []
      },
      personalBranding: {
        professionalSummary: '',
        careerObjective: '',
        personalityTraits: [],
        values: [],
        interests: [],
        achievements: []
      },
      customFields: {},
      aiPersonalization: {
        writingStyle: 'professional', // 'professional', 'casual', 'creative', 'academic'
        tonePreference: 'confident', // 'confident', 'humble', 'enthusiastic', 'balanced'
        focusAreas: [], // Areas to emphasize in AI suggestions
        avoidKeywords: [], // Keywords to avoid
        preferredLength: 'medium', // 'short', 'medium', 'long'
        industryContext: '',
        careerLevel: 'mid-level' // 'entry', 'mid-level', 'senior', 'executive'
      }
    };
    
    this.resumeStructure = {
      id: '',
      fileName: '',
      uploadDate: '',
      parsedData: {
        personalInfo: {},
        experience: [],
        education: [],
        skills: [],
        projects: [],
        certifications: [],
        languages: [],
        achievements: [],
        rawText: ''
      },
      linkedProfiles: [], // Profile IDs that use this resume
      aiInsights: {
        keyStrengths: [],
        suggestedImprovements: [],
        industryFit: [],
        skillGaps: [],
        careerTrajectory: ''
      }
    };
  }
  
  // Profile Management
  async createProfile(profileData) {
    const profiles = await this.getAllProfiles();
    const newProfile = {
      ...this.defaultProfileStructure,
      ...profileData,
      id: this.generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    profiles[newProfile.id] = newProfile;
    await this.setStorageData('userProfiles', profiles);
    
    // If this is the first profile, make it active
    const profileCount = Object.keys(profiles).length;
    if (profileCount === 1) {
      await this.setActiveProfile(newProfile.id);
    }
    
    return newProfile.id;
  }
  
  async updateProfile(profileId, updates) {
    const profiles = await this.getAllProfiles();
    if (profiles[profileId]) {
      profiles[profileId] = {
        ...profiles[profileId],
        ...updates,
        updatedAt: new Date().toISOString()
      };
      await this.setStorageData('userProfiles', profiles);
      return true;
    }
    return false;
  }
  
  async deleteProfile(profileId) {
    const profiles = await this.getAllProfiles();
    const settings = await this.getStorageData('appSettings');
    
    if (profiles[profileId]) {
      delete profiles[profileId];
      await this.setStorageData('userProfiles', profiles);
      
      // If deleted profile was active, set another as active
      if (settings.appSettings?.activeProfileId === profileId) {
        const remainingIds = Object.keys(profiles);
        const newActiveId = remainingIds.length > 0 ? remainingIds[0] : null;
        await this.setActiveProfile(newActiveId);
      }
      
      return true;
    }
    return false;
  }
  
  async getAllProfiles() {
    const data = await this.getStorageData('userProfiles');
    return data.userProfiles || {};
  }
  
  async getProfile(profileId) {
    const profiles = await this.getAllProfiles();
    return profiles[profileId] || null;
  }
  
  async getActiveProfile() {
    const settings = await this.getStorageData('appSettings');
    const activeId = settings.appSettings?.activeProfileId;
    
    if (activeId) {
      return await this.getProfile(activeId);
    }
    
    // Fallback: get first available profile
    const profiles = await this.getAllProfiles();
    const profileIds = Object.keys(profiles);
    return profileIds.length > 0 ? profiles[profileIds[0]] : null;
  }
  
  async setActiveProfile(profileId) {
    const settings = await this.getStorageData('appSettings');
    const appSettings = settings.appSettings || {};
    
    appSettings.activeProfileId = profileId;
    await this.setStorageData('appSettings', appSettings);
    
    return profileId;
  }
  
  async duplicateProfile(profileId, newName) {
    const originalProfile = await this.getProfile(profileId);
    if (!originalProfile) return null;
    
    const duplicatedProfile = {
      ...originalProfile,
      id: this.generateId(),
      displayName: newName,
      name: newName.toLowerCase().replace(/\s+/g, '_'),
      isActive: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    const profiles = await this.getAllProfiles();
    profiles[duplicatedProfile.id] = duplicatedProfile;
    await this.setStorageData('userProfiles', profiles);
    
    return duplicatedProfile.id;
  }
  
  // Resume Management
  async uploadResume(file, linkedProfileIds = []) {
    try {
      const resumeData = {
        ...this.resumeStructure,
        id: this.generateId(),
        fileName: file.name,
        uploadDate: new Date().toISOString(),
        linkedProfiles: linkedProfileIds
      };
      
      // Parse resume content
      const parsedData = await this.parseResumeFile(file);
      resumeData.parsedData = parsedData;
      
      // Generate AI insights
      resumeData.aiInsights = await this.generateResumeInsights(parsedData);
      
      // Save resume
      const resumes = await this.getAllResumes();
      resumes[resumeData.id] = resumeData;
      await this.setStorageData('userResumes', resumes);
      
      // Auto-update linked profiles with resume data
      for (const profileId of linkedProfileIds) {
        await this.syncResumeToProfile(resumeData.id, profileId);
      }
      
      return resumeData.id;
    } catch (error) {
      console.error('Resume upload failed:', error);
      throw error;
    }
  }
  
  async parseResumeFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          let text = '';
          
          if (file.type === 'application/pdf') {
            // For PDF files, we'd need a PDF parser library
            // For now, we'll ask user to copy-paste or use text files
            text = 'PDF parsing requires additional setup. Please use text files for now.';
          } else if (file.type.includes('text') || file.name.endsWith('.txt')) {
            text = e.target.result;
          } else if (file.name.endsWith('.docx')) {
            // For DOCX, we'd need mammoth.js or similar
            text = 'DOCX parsing requires additional setup. Please use text files for now.';
          } else {
            text = e.target.result;
          }
          
          const parsedData = this.extractResumeData(text);
          resolve(parsedData);
          
        } catch (error) {
          reject(error);
        }
      };
      
      reader.onerror = () => reject(new Error('File reading failed'));
      reader.readAsText(file);
    });
  }
  
  extractResumeData(text) {
    const data = {
      personalInfo: {},
      experience: [],
      education: [],
      skills: [],
      projects: [],
      certifications: [],
      languages: [],
      achievements: [],
      rawText: text
    };
    
    // Basic extraction patterns (can be enhanced with AI)
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    // Extract email
    const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch) data.personalInfo.email = emailMatch[0];
    
    // Extract phone
    const phoneMatch = text.match(/(\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}/);
    if (phoneMatch) data.personalInfo.phone = phoneMatch[0];
    
    // Extract skills (look for common skill section headers)
    const skillSection = this.findSection(lines, ['skills', 'technical skills', 'core competencies']);
    if (skillSection.length > 0) {
      data.skills = this.extractSkills(skillSection.join(' '));
    }
    
    // Extract experience (basic pattern)
    const experienceSection = this.findSection(lines, ['experience', 'work experience', 'employment']);
    if (experienceSection.length > 0) {
      data.experience = this.extractExperience(experienceSection);
    }
    
    // Extract education
    const educationSection = this.findSection(lines, ['education', 'academic background']);
    if (educationSection.length > 0) {
      data.education = this.extractEducation(educationSection);
    }
    
    return data;
  }
  
  findSection(lines, headers) {
    const section = [];
    let inSection = false;
    let sectionStartIndex = -1;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].toLowerCase();
      
      if (headers.some(header => line.includes(header))) {
        inSection = true;
        sectionStartIndex = i + 1;
        continue;
      }
      
      if (inSection) {
        // Stop if we hit another section header
        if (line.match(/^[A-Z\s]+$/) && line.length > 3) {
          break;
        }
        section.push(lines[i]);
      }
    }
    
    return section;
  }
  
  extractSkills(text) {
    // Common skill extraction patterns
    const skillPatterns = [
      /JavaScript|Python|Java|C\+\+|React|Node\.js|HTML|CSS|SQL|MongoDB|AWS|Docker/gi,
      /Machine Learning|Data Science|AI|Analytics|Statistics/gi,
      /Leadership|Management|Communication|Problem Solving|Team Work/gi
    ];
    
    const skills = [];
    skillPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        skills.push(...matches);
      }
    });
    
    return [...new Set(skills)]; // Remove duplicates
  }
  
  extractExperience(lines) {
    const experience = [];
    let currentJob = null;
    
    lines.forEach(line => {
      // Look for job title patterns
      if (line.match(/\b(Developer|Engineer|Manager|Analyst|Consultant|Director)\b/i)) {
        if (currentJob) {
          experience.push(currentJob);
        }
        currentJob = {
          title: line,
          company: '',
          duration: '',
          description: []
        };
      } else if (currentJob && line.match(/\b(Inc|LLC|Corp|Company|Ltd)\b/i)) {
        currentJob.company = line;
      } else if (currentJob && line.match(/\d{4}/)) {
        currentJob.duration = line;
      } else if (currentJob && line.length > 10) {
        currentJob.description.push(line);
      }
    });
    
    if (currentJob) {
      experience.push(currentJob);
    }
    
    return experience;
  }
  
  extractEducation(lines) {
    const education = [];
    
    lines.forEach(line => {
      if (line.match(/\b(Bachelor|Master|PhD|Degree|University|College)\b/i)) {
        education.push({
          degree: line,
          institution: '',
          year: ''
        });
      }
    });
    
    return education;
  }
  
  async generateResumeInsights(parsedData) {
    // This would use AI to analyze the resume
    // For now, return basic insights
    return {
      keyStrengths: this.identifyStrengths(parsedData),
      suggestedImprovements: this.suggestImprovements(parsedData),
      industryFit: this.assessIndustryFit(parsedData),
      skillGaps: [],
      careerTrajectory: this.analyzeCareerTrajectory(parsedData)
    };
  }
  
  identifyStrengths(data) {
    const strengths = [];
    
    if (data.skills.length > 5) strengths.push('Diverse technical skill set');
    if (data.experience.length > 2) strengths.push('Solid work experience');
    if (data.education.length > 0) strengths.push('Strong educational background');
    if (data.projects.length > 0) strengths.push('Hands-on project experience');
    
    return strengths;
  }
  
  suggestImprovements(data) {
    const improvements = [];
    
    if (data.skills.length < 3) improvements.push('Add more relevant skills');
    if (data.achievements.length === 0) improvements.push('Include quantifiable achievements');
    if (data.projects.length === 0) improvements.push('Add project experiences');
    
    return improvements;
  }
  
  assessIndustryFit(data) {
    const skills = data.skills.map(s => s.toLowerCase());
    const industries = [];
    
    if (skills.some(s => ['javascript', 'react', 'node', 'python'].includes(s))) {
      industries.push('Software Development');
    }
    if (skills.some(s => ['machine learning', 'data science', 'analytics'].includes(s))) {
      industries.push('Data Science');
    }
    if (skills.some(s => ['leadership', 'management', 'strategy'].includes(s))) {
      industries.push('Management Consulting');
    }
    
    return industries;
  }
  
  analyzeCareerTrajectory(data) {
    if (data.experience.length === 0) return 'Entry level professional';
    if (data.experience.length <= 2) return 'Early career professional';
    if (data.experience.length <= 4) return 'Mid-level professional';
    return 'Senior professional';
  }
  
  async syncResumeToProfile(resumeId, profileId) {
    const resume = await this.getResume(resumeId);
    const profile = await this.getProfile(profileId);
    
    if (!resume || !profile) return false;
    
    const updates = {
      basicInfo: {
        ...profile.basicInfo,
        ...resume.parsedData.personalInfo
      },
      professional: {
        ...profile.professional,
        skills: [...new Set([...profile.professional.skills, ...resume.parsedData.skills])],
        experience: resume.parsedData.rawText // Store raw text for AI context
      },
      personalBranding: {
        ...profile.personalBranding,
        achievements: [...new Set([...profile.personalBranding.achievements, ...resume.parsedData.achievements])]
      }
    };
    
    return await this.updateProfile(profileId, updates);
  }
  
  async getAllResumes() {
    const data = await this.getStorageData('userResumes');
    return data.userResumes || {};
  }
  
  async getResume(resumeId) {
    const resumes = await this.getAllResumes();
    return resumes[resumeId] || null;
  }
  
  async deleteResume(resumeId) {
    const resumes = await this.getAllResumes();
    if (resumes[resumeId]) {
      delete resumes[resumeId];
      await this.setStorageData('userResumes', resumes);
      return true;
    }
    return false;
  }
  
  // AI Personalization
  async getPersonalizedPrompt(fieldType, profileId = null) {
    const profile = profileId ? await this.getProfile(profileId) : await this.getActiveProfile();
    
    if (!profile) {
      return this.getGenericPrompt(fieldType);
    }
    
    const context = this.buildPersonalizedContext(profile, fieldType);
    return this.createPersonalizedPrompt(fieldType, context, profile.aiPersonalization);
  }
  
  buildPersonalizedContext(profile, fieldType) {
    const context = {
      name: profile.basicInfo.fullName || profile.basicInfo.firstName,
      industry: profile.professional.industry,
      currentRole: profile.professional.currentTitle,
      experience: profile.professional.experience,
      skills: profile.professional.skills.slice(0, 8), // Top 8 skills
      education: profile.education.degree,
      careerLevel: profile.aiPersonalization.careerLevel,
      personalityTraits: profile.personalBranding.personalityTraits.slice(0, 3),
      achievements: profile.personalBranding.achievements.slice(0, 3),
      values: profile.personalBranding.values.slice(0, 3),
      focusAreas: profile.aiPersonalization.focusAreas,
      writingStyle: profile.aiPersonalization.writingStyle,
      tonePreference: profile.aiPersonalization.tonePreference
    };
    
    return context;
  }
  
  createPersonalizedPrompt(fieldType, context, aiPrefs) {
    const basePrompts = {
      bio: this.createBioPrompt(context, aiPrefs),
      message: this.createMessagePrompt(context, aiPrefs),
      reason: this.createReasonPrompt(context, aiPrefs),
      experience: this.createExperiencePrompt(context, aiPrefs),
      objective: this.createObjectivePrompt(context, aiPrefs)
    };
    
    return basePrompts[fieldType] || this.getGenericPrompt(fieldType);
  }
  
  createBioPrompt(context, aiPrefs) {
    const styleGuide = this.getStyleGuide(aiPrefs.writingStyle, aiPrefs.tonePreference);
    const lengthGuide = this.getLengthGuide(aiPrefs.preferredLength, 'bio');
    
    return `Write a professional bio (${lengthGuide}) for ${context.name}, a ${context.careerLevel} ${context.currentRole} in ${context.industry}.

Key details to incorporate:
- Current role: ${context.currentRole}
- Industry: ${context.industry}
- Top skills: ${context.skills.join(', ')}
- Education: ${context.education}
- Key achievements: ${context.achievements.join(', ')}
- Personality traits: ${context.personalityTraits.join(', ')}

Writing style: ${styleGuide}
Tone: ${aiPrefs.tonePreference}

${aiPrefs.focusAreas.length > 0 ? `Focus on: ${aiPrefs.focusAreas.join(', ')}` : ''}
${aiPrefs.avoidKeywords.length > 0 ? `Avoid mentioning: ${aiPrefs.avoidKeywords.join(', ')}` : ''}

Make it engaging, authentic, and tailored for professional contexts.`;
  }
  
  createMessagePrompt(context, aiPrefs) {
    const styleGuide = this.getStyleGuide(aiPrefs.writingStyle, aiPrefs.tonePreference);
    
    return `Write a professional message/comment as ${context.name}, a ${context.currentRole} in ${context.industry}.

Style: ${styleGuide}
Tone: ${aiPrefs.tonePreference}
Length: Brief and impactful (20-40 words)

Make it sound authentic to someone with their background and personality.`;
  }
  
  createReasonPrompt(context, aiPrefs) {
    return `Write a compelling reason/motivation statement for ${context.name}, a ${context.careerLevel} professional.

Background:
- Role: ${context.currentRole}
- Industry: ${context.industry}
- Values: ${context.values.join(', ')}
- Career focus: ${aiPrefs.focusAreas.join(', ')}

Tone: ${aiPrefs.tonePreference}
Length: 30-50 words

Make it genuine and aligned with their career trajectory.`;
  }
  
  createExperiencePrompt(context, aiPrefs) {
    return `Write an experience summary for ${context.name}.

Details:
- Current level: ${context.careerLevel}
- Role: ${context.currentRole}
- Industry: ${context.industry}
- Key skills: ${context.skills.slice(0, 5).join(', ')}
- Achievements: ${context.achievements.slice(0, 2).join(', ')}

Style: ${aiPrefs.writingStyle}
Tone: ${aiPrefs.tonePreference}
Length: 50-70 words

Highlight their unique value proposition and career progression.`;
  }
  
  createObjectivePrompt(context, aiPrefs) {
    return `Write a career objective for ${context.name}.

Profile:
- Career level: ${context.careerLevel}
- Current focus: ${aiPrefs.focusAreas.join(', ')}
- Values: ${context.values.join(', ')}
- Industry: ${context.industry}

Tone: ${aiPrefs.tonePreference}
Length: 25-40 words

Make it aspirational yet realistic for their career stage.`;
  }
  
  getStyleGuide(writingStyle, tone) {
    const styleGuides = {
      professional: 'Formal, industry-appropriate language with focus on achievements',
      casual: 'Conversational, approachable tone while maintaining professionalism',
      creative: 'Engaging, unique voice that stands out while remaining professional',
      academic: 'Scholarly tone with emphasis on research, analysis, and credentials'
    };
    
    return styleGuides[writingStyle] || styleGuides.professional;
  }
  
  getLengthGuide(preferredLength, fieldType) {
    const lengthGuides = {
      bio: {
        short: '40-60 words',
        medium: '60-80 words',
        long: '80-120 words'
      },
      message: {
        short: '15-25 words',
        medium: '25-40 words',
        long: '40-60 words'
      }
    };
    
    return lengthGuides[fieldType]?.[preferredLength] || lengthGuides[fieldType]?.medium || '30-60 words';
  }
  
  getGenericPrompt(fieldType) {
    const genericPrompts = {
      bio: 'Write a professional bio highlighting key skills and experience.',
      message: 'Write a brief, professional message or comment.',
      reason: 'Write a compelling reason or motivation statement.',
      experience: 'Write a concise experience summary.',
      objective: 'Write a clear career objective statement.'
    };
    
    return genericPrompts[fieldType] || 'Write appropriate professional content for this field.';
  }
  
  // Utility methods
  generateId() {
    return 'profile_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  
  async setStorageData(key, value) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set({ [key]: value }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  }
  
  async getStorageData(key) {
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
  
  // Migration helper for existing users
  async migrateOldProfileData() {
    const oldProfile = await this.getStorageData('userProfile');
    
    if (oldProfile.userProfile && Object.keys(oldProfile.userProfile).length > 0) {
      console.log('Migrating old profile data...');
      
      const migratedProfile = {
        displayName: 'Default Profile',
        name: 'default_profile',
        type: 'professional',
        icon: '👤',
        basicInfo: {
          fullName: oldProfile.userProfile.name || '',
          email: oldProfile.userProfile.email || '',
          phone: oldProfile.userProfile.phone || '',
          address: oldProfile.userProfile.address || '',
          linkedin: oldProfile.userProfile.linkedin || ''
        },
        professional: {
          company: oldProfile.userProfile.company || '',
          currentTitle: oldProfile.userProfile.position || '',
          skills: [],
          certifications: [],
          languages: []
        }
      };
      
      const newProfileId = await this.createProfile(migratedProfile);
      console.log('Migration completed. New profile ID:', newProfileId);
      
      // Remove old data
      await chrome.storage.local.remove('userProfile');
      
      return newProfileId;
    }
    
    return null;
  }
}

// Make it globally available
if (typeof window !== 'undefined') {
  window.EnhancedStorageManager = EnhancedStorageManager;
}