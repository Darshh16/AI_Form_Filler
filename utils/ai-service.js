// utils/ai-service.js
class AIService {
  constructor() {
    this.baseUrl = 'https://api.openai.com/v1';
  }
  
  async getApiKey() {
    const aiSettings = await StorageManager.get('aiSettings');
    return aiSettings?.apiKey;
  }
  
  async isEnabled() {
    const aiSettings = await StorageManager.get('aiSettings');
    return aiSettings?.enabled && aiSettings?.apiKey;
  }
  
  async generateSuggestion(fieldType, context = '') {
    if (!await this.isEnabled()) {
      throw new Error('AI service is not enabled or configured');
    }
    
    const apiKey = await this.getApiKey();
    const prompt = this.createPrompt(fieldType, context);
    
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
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
            content: 'You are a helpful assistant that generates appropriate content for form fields. Keep responses concise, professional, and relevant.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'API request failed');
    }
    
    const data = await response.json();
    return data.choices[0].message.content.trim();
  }
  
  createPrompt(fieldType, context) {
    const prompts = {
      bio: `Generate a professional bio/about section for someone. Keep it under 100 words and professional. Context: ${context}`,
      reason: `Generate a brief, professional reason or message for a form. Keep it polite and concise. Context: ${context}`,
      message: `Generate a professional message or comment. Keep it brief and appropriate. Context: ${context}`,
      description: `Generate a brief description. Keep it professional and relevant. Context: ${context}`,
      general: `Generate appropriate content for this form field. Keep it professional and concise. Context: ${context}, Field type: ${fieldType}`
    };
    
    return prompts[fieldType] || prompts.general;
  }
}

// Make it available globally
if (typeof window !== 'undefined') {
  window.AIService = AIService;
}