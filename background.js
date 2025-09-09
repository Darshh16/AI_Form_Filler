// background.js - Fixed with updated Groq model
console.log('🤖 Auto Form Filler background script loaded');

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('🎯 Auto Form Filler installed');
  
  // Set default storage values
  chrome.storage.local.set({
    userProfile: {
      name: '',
      email: '',
      phone: '',
      address: '',
      company: '',
      position: '',
      linkedin: ''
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
      lastResetDate: new Date().toDateString()
    }
  });
});

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📨 Background received message:', request.action);
  
  if (request.action === 'getProfile') {
    chrome.storage.local.get('userProfile', (data) => {
      const profile = data.userProfile || {};
      console.log('👤 Sending profile:', profile);
      sendResponse(profile);
    });
    return true;
  }
  
  if (request.action === 'generateAISuggestion') {
    console.log('🤖 Generating AI suggestion for:', request.fieldType);
    
    generateAISuggestion(request.fieldType, request.context)
      .then(suggestion => {
        console.log('✅ AI suggestion generated:', suggestion.substring(0, 50) + '...');
        updateAIUsageStats();
        sendResponse({ suggestion });
      })
      .catch(error => {
        console.error('❌ AI suggestion error:', error);
        sendResponse({ error: error.message });
      });
    return true;
  }
  
  if (request.action === 'updateFormStats') {
    updateFormStats(request.count || 1);
    sendResponse({ success: true });
    return true;
  }
});

async function generateAISuggestion(fieldType, context) {
  try {
    // Get AI settings
    const settings = await getStorageData('aiSettings');
    const aiSettings = settings.aiSettings || settings || {};
    
    console.log('🔧 AI settings check:', {
      enabled: aiSettings.enabled,
      provider: aiSettings.provider,
      hasGroqKey: !!aiSettings.groqKey
    });
    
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
    
    console.log(`🤖 Generating ${fieldType} suggestion using ${provider}`);
    
    // Generate suggestion based on provider
    switch (provider) {
      case 'groq':
        return await generateGroqSuggestion(apiKey, fieldType, context);
      case 'gemini':
        return await generateGeminiSuggestion(apiKey, fieldType, context);
      case 'openai':
        return await generateOpenAISuggestion(apiKey, fieldType, context);
      default:
        throw new Error('Invalid provider');
    }
    
  } catch (error) {
    console.error('❌ AI suggestion generation failed:', error);
    throw error;
  }
}

async function generateGroqSuggestion(apiKey, fieldType, context) {
  console.log('🚀 Using Groq with updated model...');
  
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
          role: 'system',
          content: getSystemPrompt()
        },
        {
          role: 'user',
          content: createPrompt(fieldType, context)
        }
      ],
      max_tokens: 150,
      temperature: 0.7,
      stream: false
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    console.error('❌ Groq API error:', error);
    throw new Error(error.error?.message || `Groq API error: ${response.status}`);
  }
  
  const data = await response.json();
  const suggestion = data.choices[0].message.content.trim();
  
  console.log('✨ Groq suggestion generated');
  return suggestion;
}

async function generateGeminiSuggestion(apiKey, fieldType, context) {
  console.log('🎯 Using Gemini...');
  
  const prompt = getSystemPrompt() + '\n\n' + createPrompt(fieldType, context);
  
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
        maxOutputTokens: 150,
      }
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    console.error('❌ Gemini API error:', error);
    throw new Error(error.error?.message || `Gemini API error: ${response.status}`);
  }
  
  const data = await response.json();
  
  if (!data.candidates || data.candidates.length === 0) {
    throw new Error('No response generated by Gemini');
  }
  
  const content = data.candidates[0].content;
  if (!content || !content.parts || content.parts.length === 0) {
    throw new Error('Empty response from Gemini');
  }
  
  const suggestion = content.parts[0].text.trim();
  console.log('✨ Gemini suggestion generated');
  return suggestion;
}

async function generateOpenAISuggestion(apiKey, fieldType, context) {
  console.log('💰 Using OpenAI...');
  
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
          content: getSystemPrompt()
        },
        {
          role: 'user',
          content: createPrompt(fieldType, context)
        }
      ],
      max_tokens: 150,
      temperature: 0.7
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    console.error('❌ OpenAI API error:', error);
    throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
  }
  
  const data = await response.json();
  const suggestion = data.choices[0].message.content.trim();
  
  console.log('✨ OpenAI suggestion generated');
  return suggestion;
}

function getSystemPrompt() {
  return `You are a professional writing assistant that generates appropriate content for web form fields.

Key guidelines:
- Write in a professional, polite tone
- Keep responses concise and relevant
- For bio/about fields: 2-3 sentences, 50-80 words
- For message/comment fields: Brief and courteous, 20-40 words  
- For reason/motivation fields: Professional explanations, 20-50 words
- Avoid overly personal details or controversial topics
- Make content sound natural and human-like
- Generate content suitable for professional/business contexts`;
}

function createPrompt(fieldType, context) {
  const prompts = {
    bio: `Write a professional bio or "about me" section (60-80 words). Make it engaging but generic enough to be widely applicable. Focus on professional qualities and interests. Context: ${context}`,
    
    message: `Write a brief, professional message or comment (25-40 words). Keep it polite and appropriate for business communication. Context: ${context}`,
    
    reason: `Write a professional reason or explanation (25-50 words). Make it realistic and appropriate for the given context. Focus on genuine motivations. Context: ${context}`,
    
    description: `Write a brief, professional description (40-60 words). Keep it relevant and engaging. Context: ${context}`,
    
    motivation: `Write a brief motivation statement explaining interest or goals (30-50 words). Focus on professional growth and genuine interest. Context: ${context}`,
    
    experience: `Write a brief experience summary (50-70 words). Keep it professional and highlight key skills/background. Context: ${context}`,
    
    objective: `Write a professional objective or goal statement (25-40 words). Focus on career growth and value proposition. Context: ${context}`,
    
    cover_letter: `Write a brief cover letter excerpt (60-80 words). Keep it professional and engaging, highlighting interest and qualifications. Context: ${context}`,
    
    general: `Write appropriate professional content for this form field (30-60 words). Field type: ${fieldType}, Context: ${context}`
  };
  
  return prompts[fieldType] || prompts.general;
}

async function updateAIUsageStats() {
  try {
    const stats = await getStorageData('usageStats');
    const currentStats = stats.usageStats || stats || {
      formsFilledToday: 0,
      aiSuggestionsUsed: 0,
      lastResetDate: new Date().toDateString()
    };
    
    // Reset daily stats if it's a new day
    const today = new Date().toDateString();
    if (currentStats.lastResetDate !== today) {
      currentStats.formsFilledToday = 0;
      currentStats.lastResetDate = today;
    }
    
    currentStats.aiSuggestionsUsed = (currentStats.aiSuggestionsUsed || 0) + 1;
    
    await chrome.storage.local.set({ usageStats: currentStats });
    console.log('📊 AI usage updated:', currentStats.aiSuggestionsUsed);
    
  } catch (error) {
    console.error('⚠️ Failed to update AI usage stats:', error);
  }
}

async function updateFormStats(count = 1) {
  try {
    const stats = await getStorageData('usageStats');
    const currentStats = stats.usageStats || stats || {
      formsFilledToday: 0,
      aiSuggestionsUsed: 0,
      lastResetDate: new Date().toDateString()
    };
    
    const today = new Date().toDateString();
    if (currentStats.lastResetDate !== today) {
      currentStats.formsFilledToday = 0;
      currentStats.lastResetDate = today;
    }
    
    currentStats.formsFilledToday = (currentStats.formsFilledToday || 0) + count;
    
    await chrome.storage.local.set({ usageStats: currentStats });
    console.log('📊 Form stats updated:', currentStats.formsFilledToday);
    
  } catch (error) {
    console.error('⚠️ Failed to update form stats:', error);
  }
}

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