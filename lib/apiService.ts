// lib/apiService.ts - FIXED VERSION
class ApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = '/api/interview';
  }

  async makeRequest(endpoint: string, options: RequestInit = {}) {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  async getInterview(interviewId: string) {
    console.log('📋 Fetching interview from API:', interviewId);
    
    try {
      // Using POST method
      const response = await this.makeRequest('', {
        method: 'POST',
        body: JSON.stringify({
          action: 'getInterview',
          interviewId: interviewId
        }),
      });

      console.log('✅ API response:', response);
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch interview:', error);
      throw error;
    }
  }

  async updateInterview(interviewId: string, data: any) {
    console.log('📝 Updating interview:', interviewId, data);
    
    try {
      const response = await this.makeRequest('', {
        method: 'POST',
        body: JSON.stringify({
          action: 'updateInterview',
          interviewId: interviewId,
          data: data
        }),
      });

      console.log('✅ Interview updated successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to update interview:', error);
      throw error;
    }
  }

  async createFeedback(data: any) {
    console.log('📝 Creating feedback:', data);
    
    try {
      const response = await this.makeRequest('', {
        method: 'POST',
        body: JSON.stringify({
          action: 'createFeedback',
          data: data
        }),
      });

      console.log('✅ Feedback created successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to create feedback:', error);
      throw error;
    }
  }
}

export const apiService = new ApiService();