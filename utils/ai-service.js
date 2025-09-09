// utils/ai-service.js - Updated with Gemini and Groq support
class AIService {
  constructor() {
    this.providers = {
      openai: {
        name: 'OpenAI',
        baseUrl: 'https://api.openai.com/v1/chat/completions',
        model: 'gpt-3.5-turbo'
      },
      gemini: {
        name: 'Google Gemini',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
        model: 'gemini-pro'
      },
      groq: {
        name: 'Groq',
        baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
        model: 'llama3-8b-8192' // Fast and good quality
      }
    };
  }
  
  async getAISettings() {
    const aiSettings = await StorageManager.get('aiSettings');
    return aiSettings || {
      enabled: false,
      provider: 'groq', // Default to Groq
      openaiKey: '',
      geminiKey: '',
      groqKey: ''
    };
  }
  
  async isEnabled() {
    const settings = await this.getAISettings();
    const hasKey = this.hasValidKey(settings);
    return settings.enabled && hasKey;
  }
  
  hasValidKey(settings) {
    switch (settings.provider) {
      case 'openai': return !!settings.openaiKey;
      case 'gemini': return !!settings.geminiKey;
      case 'groq': return !!settings.groqKey;
      default: return false;
    }
  }
  
  async generateSuggestion(fieldType, context = '') {
    if (!await this.isEnabled()) {
      throw new Error('AI service is not enabled or configured');
    }
    
    const settings = await this.getAISettings();
    const provider = this.providers[settings.provider];
    
    if (!provider) {
      throw new Error(`Unknown AI provider: ${settings.provider}`);
    }
    
    console.log(`🤖 Using ${provider.name} for ${fieldType} suggestion`);
    
    try {
      switch (settings.provider) {
        case 'openai':
          return await this.generateOpenAI(settings, fieldType, context);
        case 'gemini':
          return await this.generateGemini(settings, fieldType, context);
        case 'groq':
          return await this.generateGroq(settings, fieldType, context);
        default:
          throw new Error('Invalid provider');
      }
    } catch (error) {
      console.error(`❌ ${provider.name} API error:`, error);
      throw new Error(`${provider.name} API error: ${error.message}`);
    }
  }
  
  async generateOpenAI(settings, fieldType, context) {
    const response = await fetch(this.providers.openai.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.openaiKey}`
      },
      body: JSON.stringify({
        model: this.providers.openai.model,
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt()
          },
          {
            role: 'user',
            content: this.createPrompt(fieldType, context)
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    return data.choices[0].message.content.trim();
  }
  
  async generateGemini(settings, fieldType, context) {
    const prompt = this.getSystemPrompt() + '\n\n' + this.createPrompt(fieldType, context);
    
    const response = await fetch(`${this.providers.gemini.baseUrl}?key=${settings.geminiKey}`, {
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
      throw new Error(error.error?.message || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.candidates || data.candidates.length === 0) {
      throw new Error('No response generated');
    }
    
    const content = data.candidates[0].content;
    if (!content || !content.parts || content.parts.length === 0) {
      throw new Error('Empty response from Gemini');
    }
    
    return content.parts[0].text.trim();
  }
  
  async generateGroq(settings, fieldType, context) {
    const response = await fetch(this.providers.groq.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.groqKey}`
      },
      body: JSON.stringify({
        model: this.providers.groq.model,
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt()
          },
          {
            role: 'user',
            content: this.createPrompt(fieldType, context)
          }
        ],
        max_tokens: 150,
        temperature: 0.7,
        stream: false
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    return data.choices[0].message.content.trim();
  }
  
  getSystemPrompt() {
    return `You are a helpful AI assistant that generates appropriate, professional content for web form fields. 

Rules:
- Keep responses concise and relevant
- Use professional, polite language
- For bio fields: 2-3 sentences max
- For message fields: Be brief and courteous  
- For reason fields: Provide realistic, professional reasons
- Avoid personal details or controversial topics
- Generate content that sounds natural and human-like`;
  }
  
  createPrompt(fieldType, context) {
    const prompts = {
      bio: `Generate a professional bio/about section (50-80 words). Make it generic but engaging. Context: ${context}`,
      
      message: `Generate a brief, professional message or comment (20-40 words). Keep it polite and appropriate. Context: ${context}`,
      
      reason: `Generate a professional reason or explanation (20-50 words). Make it realistic and appropriate for the context. Context: ${context}`,
      
      description: `Generate a brief, professional description (30-60 words). Context: ${context}`,
      
      motivation: `Generate a brief motivation statement or why you're interested (30-50 words). Context: ${context}`,
      
      experience: `Generate a brief experience summary (40-70 words). Keep it professional and generic. Context: ${context}`,
      
      objective: `Generate a brief objective or goal statement (20-40 words). Context: ${context}`,
      
      cover_letter: `Generate a brief cover letter excerpt (50-80 words). Keep it professional and engaging. Context: ${context}`,
      
      general: `Generate appropriate professional content for this form field (20-60 words). Context: ${context}, Field type: ${fieldType}`
    };
    
    return prompts[fieldType] || prompts.general;
  }
  
  // Test connection method
  async testConnection(provider, apiKey) {
    try {
      switch (provider) {
        case 'openai':
          return await this.testOpenAI(apiKey);
        case 'gemini':
          return await this.testGemini(apiKey);
        case 'groq':
          return await this.testGroq(apiKey);
        default:
          throw new Error('Unknown provider');
      }
    } catch (error) {
      throw new Error(`Connection test failed: ${error.message}`);
    }
  }
  
  async testOpenAI(apiKey) {
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    
    if (!response.ok) {
      throw new Error('Invalid API key or quota exceeded');
    }
    
    return 'OpenAI connection successful';
  }
  
  async testGemini(apiKey) {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Hello' }] }]
      })
    });
    
    if (!response.ok) {
      throw new Error('Invalid API key or quota exceeded');
    }
    
    return 'Gemini connection successful';
  }
  
  async testGroq(apiKey) {
    const response = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    
    if (!response.ok) {
      throw new Error('Invalid API key or rate limit exceeded');
    }
    
    return 'Groq connection successful';
  }
}

// Make it available globally
if (typeof window !== 'undefined') {
  window.AIService = AIService;
}