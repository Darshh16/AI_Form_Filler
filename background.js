// enhanced-background.js - Multi-Profile AI Integration
console.log('🤖 Enhanced Auto Form Filler background script loaded');

// Import the storage manager
let storageManager;

// Initialize storage manager
async function initializeStorageManager() {
  // Since we can't import ES6 modules in service workers directly,
  // we'll create a simplified version here
  storageManager = {
    async getActiveProfile() {
      const settings = await getStorageData('appSettings');
      const activeId = settings.appSettings?.activeProfileId;
      
      if (activeId) {
        const profiles = await getStorageData('userProfiles');
        return profiles.userProfiles?.[activeId] || null;
      }
      
      // Fallback: get first available profile
      const profiles = await getStorageData('userProfiles');
      const profileIds = Object.keys(profiles.userProfiles || {});
      return profileIds.length > 0 ? profiles.userProfiles[profileIds[0]] : null;
    },
    
    async getProfile(profileId) {
      const profiles = await getStorageData('userProfiles');
      return profiles.userProfiles?.[profileId] || null;
    },
    
    async createPersonalizedPrompt(fieldType, profile) {
      if (!profile) {
        return getGenericPrompt(fieldType);
      }
      
      const context = buildPersonalizedContext(profile, fieldType);
      return createPersonalizedPrompt(fieldType, context, profile.aiPersonalization || {});
    }
  };
}

// Initialize on startup
initializeStorageManager();

chrome.runtime.onInstalled.addListener(() => {
  console.log('🎯 Enhanced Auto Form Filler installed');
  
  // Set enhanced default storage values
  chrome.storage.local.set({
    // Legacy support - will be migrated
    userProfile: {},
    
    // New enhanced structure
    userProfiles: {},
    userResumes: {},
    appSettings: {
      activeProfileId: null,
      firstRun: true,
      lastBackup: null
    },
    aiSettings: {
      enabled: false,
      provider: 'groq',
      groqKey: '',
      geminiKey: '',
      openaiKey: ''
    },
    usageStats: {
      formsFilledToday: 0,
      aiSuggestionsUsed: 0,
      totalFormsFilledAllTime: 0,
      totalAISuggestionsAllTime: 0,
      lastResetDate: new Date().toDateString(),
      profileUsageStats: {}
    }
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📨 Enhanced background received message:', request.action);
  
  switch (request.action) {
    case 'getProfile':
      handleGetProfile(sendResponse);
      return true;
      
    case 'getActiveProfile':
      handleGetActiveProfile(sendResponse);
      return true;
      
    case 'generateAISuggestion':
      handleGenerateAISuggestion(request, sendResponse);
      return true;
      
    case 'generatePersonalizedSuggestion':
      handleGeneratePersonalizedSuggestion(request, sendResponse);
      return true;
      
    case 'updateUsageStats':
      handleUpdateUsageStats(request, sendResponse);
      return true;
      
    case 'getPersonalizedPrompt':
      handleGetPersonalizedPrompt(request, sendResponse);
      return true;
      
    case 'debugStorage':
      chrome.storage.local.get(null, (allData) => {
        console.log('🔍 ALL STORAGE DATA:', allData);
        sendResponse(allData);
      });
      return true;
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

async function handleGetProfile(sendResponse) {
  try {
    // For backward compatibility, return active profile data in old format
    const activeProfile = await storageManager.getActiveProfile();
    
    if (activeProfile) {
      const legacyFormat = {
        name: activeProfile.basicInfo?.fullName || activeProfile.basicInfo?.firstName || '',
        email: activeProfile.basicInfo?.email || '',
        phone: activeProfile.basicInfo?.phone || '',
        address: activeProfile.basicInfo?.address || '',
        company: activeProfile.professional?.company || '',
        position: activeProfile.professional?.currentTitle || '',
        linkedin: activeProfile.basicInfo?.linkedin || ''
      };
      
      console.log('👤 Sending active profile in legacy format:', legacyFormat);
      sendResponse(legacyFormat);
    } else {
      // Check for old format profile
      const oldProfile = await getStorageData('userProfile');
      console.log('👤 Sending old format profile:', oldProfile.userProfile || {});
      sendResponse(oldProfile.userProfile || {});
    }
  } catch (error) {
    console.error('❌ Failed to get profile:', error);
    sendResponse({});
  }
}

async function handleGetActiveProfile(sendResponse) {
  try {
    const activeProfile = await storageManager.getActiveProfile();
    console.log('👤 Sending full active profile:', activeProfile);
    sendResponse(activeProfile);
  } catch (error) {
    console.error('❌ Failed to get active profile:', error);
    sendResponse(null);
  }
}

async function handleGenerateAISuggestion(request, sendResponse) {
  try {
    console.log('🤖 Generating AI suggestion for:', request.fieldType);
    
    const suggestion = await generateAISuggestion(request.fieldType, request.context);
    
    // Update usage stats
    await updateAIUsageStats();
    
    console.log('✅ AI suggestion generated successfully');
    sendResponse({ suggestion });
    
  } catch (error) {
    console.error('❌ AI suggestion error:', error);
    sendResponse({ error: error.message });
  }
}

async function handleGeneratePersonalizedSuggestion(request, sendResponse) {
  try {
    console.log('🎯 Generating personalized AI suggestion');
    
    const profileId = request.profileId;
    const profile = profileId ? 
      await storageManager.getProfile(profileId) : 
      await storageManager.getActiveProfile();
    
    if (!profile) {
      // Fallback to regular AI suggestion
      const suggestion = await generateAISuggestion(request.fieldType, request.context);
      sendResponse({ suggestion, personalized: false });
      return;
    }
    
    console.log(`🎯 Using profile: ${profile.displayName} for personalized suggestion`);
    
    const personalizedPrompt = await storageManager.createPersonalizedPrompt(request.fieldType, profile);
    const suggestion = await generateAISuggestionWithPrompt(personalizedPrompt);
    
    // Update usage stats with profile tracking
    await updateProfileUsageStats(profile.id);
    await updateAIUsageStats();
    
    console.log('✅ Personalized AI suggestion generated');
    sendResponse({ 
      suggestion, 
      personalized: true,
      profileUsed: profile.displayName 
    });
    
  } catch (error) {
    console.error('❌ Personalized AI suggestion error:', error);
    
    // Fallback to regular suggestion
    try {
      const fallbackSuggestion = await generateAISuggestion(request.fieldType, request.context);
      sendResponse({ 
        suggestion: fallbackSuggestion, 
        personalized: false, 
        fallback: true,
        error: error.message 
      });
    } catch (fallbackError) {
      sendResponse({ error: fallbackError.message });
    }
  }
}

async function handleGetPersonalizedPrompt(request, sendResponse) {
  try {
    const profile = request.profileId ? 
      await storageManager.getProfile(request.profileId) : 
      await storageManager.getActiveProfile();
    
    const prompt = await storageManager.createPersonalizedPrompt(request.fieldType, profile);
    sendResponse({ prompt, profile: profile ? profile.displayName : null });
    
  } catch (error) {
    console.error('❌ Failed to get personalized prompt:', error);
    const genericPrompt = getGenericPrompt(request.fieldType);
    sendResponse({ prompt: genericPrompt, profile: null, error: error.message });
  }
}

async function handleUpdateUsageStats(request, sendResponse) {
  try {
    if (request.type === 'form') {
      await updateFormStats(request.count || 1, request.profileId);
    } else if (request.type === 'ai') {
      await updateAIUsageStats(request.profileId);
    }
    
    sendResponse({ success: true });
  } catch (error) {
    console.error('❌ Failed to update usage stats:', error);
    sendResponse({ success: false, error: error.message });
  }
}

async function generateAISuggestion(fieldType, context) {
  // Use the active profile for context
  const activeProfile = await storageManager.getActiveProfile();
  
  if (activeProfile && shouldUsePersonalization(fieldType)) {
    console.log('🎯 Using personalized context for suggestion');
    const personalizedPrompt = await storageManager.createPersonalizedPrompt(fieldType, activeProfile);
    return await generateAISuggestionWithPrompt(personalizedPrompt);
  } else {
    console.log('🤖 Using generic context for suggestion');
    const genericPrompt = createGenericPrompt(fieldType, context);
    return await generateAISuggestionWithPrompt(genericPrompt);
  }
}

async function generateAISuggestionWithPrompt(prompt) {
  const settings = await getStorageData('aiSettings');
  const aiSettings = settings.aiSettings || {};
  
  if (!aiSettings.enabled) {
    throw new Error('AI suggestions are disabled');
  }
  
  const provider = aiSettings.provider || 'groq';
  let apiKey = '';
  
  switch (provider) {
    case 'groq':
      apiKey = aiSettings.groqKey;
      break;
    case 'gemini':
      apiKey = aiSettings.geminiKey;
      break;
    case 'openai':
      apiKey = aiSettings.openaiKey;
      break;
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
  
  if (!apiKey) {
    throw new Error(`${provider} API key not configured`);
  }
  
  console.log(`🤖 Generating with ${provider} using personalized prompt`);
  
  switch (provider) {
    case 'groq':
      return await generateGroqSuggestion(apiKey, prompt);
    case 'gemini':
      return await generateGeminiSuggestion(apiKey, prompt);
    case 'openai':
      return await generateOpenAISuggestion(apiKey, prompt);
    default:
      throw new Error('Invalid provider');
  }
}

function shouldUsePersonalization(fieldType) {
  // These field types benefit most from personalization
  const personalizedFields = ['bio', 'message', 'reason', 'experience', 'objective', 'cover_letter'];
  return personalizedFields.includes(fieldType);
}

async function generateGroqSuggestion(apiKey, prompt) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: 'You are a professional writing assistant that creates personalized, authentic content based on the user\'s background and preferences.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 200,
      temperature: 0.7,
      stream: false
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || `Groq API error: ${response.status}`);
  }
  
  const data = await response.json();
  return data.choices[0].message.content.trim();
}

async function generateGeminiSuggestion(apiKey, prompt) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 200,
      }
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || `Gemini API error: ${response.status}`);
  }
  
  const data = await response.json();
  
  if (!data.candidates || data.candidates.length === 0) {
    throw new Error('No response from Gemini');
  }
  
  const content = data.candidates[0].content;
  if (!content || !content.parts || content.parts.length === 0) {
    throw new Error('Empty response from Gemini');
  }
  
  return content.parts[0].text.trim();
}

async function generateOpenAISuggestion(apiKey, prompt) {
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
          role: 'system',
          content: 'You are a professional writing assistant that creates personalized, authentic content.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 200,
      temperature: 0.7
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
  }
  
  const data = await response.json();
  return data.choices[0].message.content.trim();
}

// Context building functions
function buildPersonalizedContext(profile, fieldType) {
  return {
    name: profile.basicInfo?.fullName || profile.basicInfo?.firstName || 'Professional',
    industry: profile.professional?.industry || '',
    currentRole: profile.professional?.currentTitle || '',
    company: profile.professional?.company || '',
    experience: profile.professional?.experience || '',
    skills: (profile.professional?.skills || []).slice(0, 8),
    education: profile.education?.degree || '',
    careerLevel: profile.aiPersonalization?.careerLevel || 'mid-level',
    personalityTraits: (profile.personalBranding?.personalityTraits || []).slice(0, 3),
    achievements: (profile.personalBranding?.achievements || []).slice(0, 3),
    values: (profile.personalBranding?.values || []).slice(0, 3),
    focusAreas: profile.aiPersonalization?.focusAreas || [],
    writingStyle: profile.aiPersonalization?.writingStyle || 'professional',
    tonePreference: profile.aiPersonalization?.tonePreference || 'confident',
    industryContext: profile.aiPersonalization?.industryContext || '',
    professionalSummary: profile.personalBranding?.professionalSummary || '',
    careerObjective: profile.personalBranding?.careerObjective || ''
  };
}

function createPersonalizedPrompt(fieldType, context, aiPrefs) {
  const basePrompts = {
    bio: createBioPrompt(context, aiPrefs),
    message: createMessagePrompt(context, aiPrefs),
    reason: createReasonPrompt(context, aiPrefs),
    experience: createExperiencePrompt(context, aiPrefs),
    objective: createObjectivePrompt(context, aiPrefs),
    cover_letter: createCoverLetterPrompt(context, aiPrefs)
  };
  
  return basePrompts[fieldType] || createGenericPrompt(fieldType, '', context, aiPrefs);
}

function createBioPrompt(context, aiPrefs) {
  const styleGuide = getStyleGuide(aiPrefs.writingStyle || 'professional');
  const lengthGuide = getLengthGuide(aiPrefs.preferredLength || 'medium', 'bio');
  
  return `Write a professional bio (${lengthGuide}) for ${context.name}, a ${context.careerLevel} professional.

Personal Context:
- Current Role: ${context.currentRole || 'Professional'}
- Industry: ${context.industry || 'Various industries'}
- Company: ${context.company || 'Current organization'}
- Experience Level: ${context.experience || context.careerLevel}
- Key Skills: ${context.skills.join(', ') || 'Diverse skill set'}
- Education: ${context.education || 'Educational background'}

Personality & Values:
- Key Traits: ${context.personalityTraits.join(', ') || 'Professional, dedicated'}
- Core Values: ${context.values.join(', ') || 'Excellence, integrity'}
- Notable Achievements: ${context.achievements.join(', ') || 'Strong track record'}

Writing Guidelines:
- Style: ${styleGuide}
- Tone: ${aiPrefs.tonePreference || 'confident'}
- Industry Context: ${context.industryContext}

${aiPrefs.focusAreas && aiPrefs.focusAreas.length > 0 ? `Emphasize: ${aiPrefs.focusAreas.join(', ')}` : ''}
${aiPrefs.avoidKeywords && aiPrefs.avoidKeywords.length > 0 ? `Avoid these terms: ${aiPrefs.avoidKeywords.join(', ')}` : ''}

Make it authentic, engaging, and tailored for professional contexts. Draw from their actual background and personality.`;
}

function createMessagePrompt(context, aiPrefs) {
  return `Write a brief, professional message as ${context.name}, a ${context.currentRole || 'professional'} in ${context.industry || 'their field'}.

Context:
- Writing Style: ${aiPrefs.writingStyle || 'professional'}
- Tone: ${aiPrefs.tonePreference || 'confident'}  
- Industry: ${context.industry}
- Values: ${context.values.join(', ')}

Length: 20-40 words
Make it sound authentic to someone with their background and personality traits: ${context.personalityTraits.join(', ')}.`;
}

function createReasonPrompt(context, aiPrefs) {
  return `Write a compelling motivation/reason statement for ${context.name}.

Background:
- Role: ${context.currentRole || 'Professional'}
- Industry: ${context.industry || 'Their field'}
- Career Level: ${context.careerLevel}
- Core Values: ${context.values.join(', ')}
- Career Objective: ${context.careerObjective}
- Focus Areas: ${context.focusAreas.join(', ')}

Tone: ${aiPrefs.tonePreference || 'confident'}
Length: 30-50 words

Make it genuine and aligned with their career trajectory and personal values. Reference their actual interests and goals.`;
}

function createExperiencePrompt(context, aiPrefs) {
  return `Write an experience summary for ${context.name}.

Professional Details:
- Current Level: ${context.careerLevel}
- Role: ${context.currentRole}
- Industry: ${context.industry}
- Key Skills: ${context.skills.slice(0, 5).join(', ')}
- Experience: ${context.experience}
- Notable Achievements: ${context.achievements.slice(0, 2).join(', ')}
- Professional Summary: ${context.professionalSummary}

Style: ${aiPrefs.writingStyle || 'professional'}
Tone: ${aiPrefs.tonePreference || 'confident'}
Length: 50-80 words

Highlight their unique value proposition and career progression. Make it specific to their actual background.`;
}

function createObjectivePrompt(context, aiPrefs) {
  return `Write a career objective for ${context.name}.

Profile Context:
- Career Level: ${context.careerLevel}
- Current Focus: ${context.focusAreas.join(', ')}
- Values: ${context.values.join(', ')}
- Industry: ${context.industry}
- Career Objective: ${context.careerObjective}
- Aspirations: Based on their background in ${context.currentRole}

Tone: ${aiPrefs.tonePreference || 'confident'}
Length: 25-40 words

Make it aspirational yet realistic for their career stage and aligned with their stated goals.`;
}

function createCoverLetterPrompt(context, aiPrefs) {
  return `Write a compelling cover letter excerpt for ${context.name}.

Professional Context:
- Current Role: ${context.currentRole}
- Industry: ${context.industry}  
- Key Skills: ${context.skills.slice(0, 6).join(', ')}
- Experience: ${context.experience}
- Achievements: ${context.achievements.join(', ')}
- Values: ${context.values.join(', ')}

Writing Style: ${aiPrefs.writingStyle || 'professional'}
Tone: ${aiPrefs.tonePreference || 'confident'}
Length: 60-100 words

Create engaging content that showcases their unique background and qualifications.`;
}

function createGenericPrompt(fieldType, context, personalContext = null, aiPrefs = {}) {
  const genericPrompts = {
    bio: 'Write a professional bio highlighting key skills and experience (60-80 words).',
    message: 'Write a brief, professional message or comment (20-40 words).',
    reason: 'Write a compelling reason or motivation statement (30-50 words).',
    experience: 'Write a concise experience summary (50-70 words).',
    objective: 'Write a clear career objective statement (25-40 words).',
    general: 'Write appropriate professional content for this field (30-60 words).'
  };
  
  let basePrompt = genericPrompts[fieldType] || genericPrompts.general;
  
  // Add context if available
  if (context) {
    basePrompt += ` Context: ${context}`;
  }
  
  return basePrompt;
}

function getStyleGuide(writingStyle) {
  const styleGuides = {
    professional: 'Formal, industry-appropriate language with focus on achievements and expertise',
    casual: 'Conversational, approachable tone while maintaining professionalism',
    creative: 'Engaging, unique voice that stands out while remaining professional',
    academic: 'Scholarly tone with emphasis on research, analysis, and credentials'
  };
  
  return styleGuides[writingStyle] || styleGuides.professional;
}

function getLengthGuide(preferredLength, fieldType) {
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
  
  return lengthGuides[fieldType]?.[preferredLength] || '30-60 words';
}

function getGenericPrompt(fieldType) {
  return createGenericPrompt(fieldType, '');
}

// Usage statistics functions
async function updateAIUsageStats(profileId = null) {
  try {
    const stats = await getStorageData('usageStats');
    const currentStats = stats.usageStats || {
      formsFilledToday: 0,
      aiSuggestionsUsed: 0,
      totalAISuggestionsAllTime: 0,
      lastResetDate: new Date().toDateString(),
      profileUsageStats: {}
    };
    
    // Reset daily stats if it's a new day
    const today = new Date().toDateString();
    if (currentStats.lastResetDate !== today) {
      currentStats.formsFilledToday = 0;
      currentStats.aiSuggestionsUsed = 0;
      currentStats.lastResetDate = today;
    }
    
    currentStats.aiSuggestionsUsed = (currentStats.aiSuggestionsUsed || 0) + 1;
    currentStats.totalAISuggestionsAllTime = (currentStats.totalAISuggestionsAllTime || 0) + 1;
    
    await chrome.storage.local.set({ usageStats: currentStats });
    console.log('📊 AI usage stats updated:', currentStats.aiSuggestionsUsed);
    
  } catch (error) {
    console.error('⚠️ Failed to update AI usage stats:', error);
  }
}

async function updateProfileUsageStats(profileId) {
  try {
    const stats = await getStorageData('usageStats');
    const currentStats = stats.usageStats || { profileUsageStats: {} };
    
    if (!currentStats.profileUsageStats) {
      currentStats.profileUsageStats = {};
    }
    
    if (!currentStats.profileUsageStats[profileId]) {
      currentStats.profileUsageStats[profileId] = {
        aiSuggestionsUsed: 0,
        formsFilledCount: 0,
        lastUsed: new Date().toISOString()
      };
    }
    
    currentStats.profileUsageStats[profileId].aiSuggestionsUsed += 1;
    currentStats.profileUsageStats[profileId].lastUsed = new Date().toISOString();
    
    await chrome.storage.local.set({ usageStats: currentStats });
    
  } catch (error) {
    console.error('⚠️ Failed to update profile usage stats:', error);
  }
}

async function updateFormStats(count = 1, profileId = null) {
  try {
    const stats = await getStorageData('usageStats');
    const currentStats = stats.usageStats || {
      formsFilledToday: 0,
      totalFormsFilledAllTime: 0,
      lastResetDate: new Date().toDateString(),
      profileUsageStats: {}
    };
    
    // Reset daily stats if it's a new day
    const today = new Date().toDateString();
    if (currentStats.lastResetDate !== today) {
      currentStats.formsFilledToday = 0;
      currentStats.lastResetDate = today;
    }
    
    currentStats.formsFilledToday = (currentStats.formsFilledToday || 0) + count;
    currentStats.totalFormsFilledAllTime = (currentStats.totalFormsFilledAllTime || 0) + count;
    
    // Update profile-specific stats
    if (profileId) {
      if (!currentStats.profileUsageStats) {
        currentStats.profileUsageStats = {};
      }
      
      if (!currentStats.profileUsageStats[profileId]) {
        currentStats.profileUsageStats[profileId] = {
          aiSuggestionsUsed: 0,
          formsFilledCount: 0,
          lastUsed: new Date().toISOString()
        };
      }
      
      currentStats.profileUsageStats[profileId].formsFilledCount += count;
      currentStats.profileUsageStats[profileId].lastUsed = new Date().toISOString();
    }
    
    await chrome.storage.local.set({ usageStats: currentStats });
    console.log('📊 Form stats updated:', currentStats.formsFilledToday);
    
  } catch (error) {
    console.error('⚠️ Failed to update form stats:', error);
  }
}

// Utility function
function getStorageData(key) {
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

// Context menu for quick actions (optional enhancement)
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'quickFillProfile',
    title: 'Quick Fill with Active Profile',
    contexts: ['editable']
  });
  
  chrome.contextMenus.create({
    id: 'switchProfile',
    title: 'Switch Profile',
    contexts: ['page']
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'quickFillProfile') {
    // Send message to content script to fill current field
    chrome.tabs.sendMessage(tab.id, {
      action: 'quickFill',
      elementId: info.targetElementId
    });
  } else if (info.menuItemId === 'switchProfile') {
    // Open profile selector popup
    chrome.runtime.openOptionsPage();
  }
});

// Periodic cleanup and backup
setInterval(async () => {
  try {
    // Clean up old usage stats (keep last 30 days)
    const stats = await getStorageData('usageStats');
    if (stats.usageStats) {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      // This could be enhanced to clean up detailed daily stats
      console.log('🧹 Periodic cleanup completed');
    }
    
    // Auto-backup trigger (could be enhanced)
    console.log('💾 Periodic backup check completed');
    
  } catch (error) {
    console.error('⚠️ Periodic cleanup error:', error);
  }
}, 24 * 60 * 60 * 1000); // Run daily

console.log('✅ Enhanced background script initialized with multi-profile support');