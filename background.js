// background.js
console.log('Auto Form Filler background script loaded');

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('Auto Form Filler installed');
  
  // Set default storage values
  chrome.storage.local.set({
    userProfile: {
      name: '',
      email: '',
      phone: '',
      address: '',
      company: '',
      position: ''
    },
    aiSettings: {
      apiKey: '',
      enabled: true
    }
  });
});

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getProfile') {
    chrome.storage.local.get('userProfile', (data) => {
      sendResponse(data.userProfile);
    });
    return true; // Keep message channel open for async response
  }
  
  if (request.action === 'generateAISuggestion') {
    // This will call our AI service
    generateAISuggestion(request.fieldType, request.context)
      .then(suggestion => sendResponse({ suggestion }))
      .catch(error => sendResponse({ error: error.message }));
    return true;
  }
});

async function generateAISuggestion(fieldType, context) {
  // Get AI settings
  const settings = await chrome.storage.local.get('aiSettings');
  const { apiKey, enabled } = settings.aiSettings;
  
  if (!enabled || !apiKey) {
    throw new Error('AI suggestions disabled or API key not set');
  }
  
  // Make API call to OpenAI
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
          content: `You are helping fill out a form field. Generate appropriate content for a "${fieldType}" field. Keep responses concise and professional.`
        },
        {
          role: 'user',
          content: `Generate content for a ${fieldType} field. Context: ${context || 'General form'}`
        }
      ],
      max_tokens: 150,
      temperature: 0.7
    })
  });
  
  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }
  
  const data = await response.json();
  return data.choices[0].message.content.trim();
}