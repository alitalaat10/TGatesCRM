// src/services/aiService.js
import { api } from './authService';

const aiService = {
  // POST transcribe audio to text
  // Backend expects: [FromBody] AIVoiceRequest request
  // Where AIVoiceRequest contains: AudioFile (IFormFile) and SystemPrompt (string)
  transcribe: async (audioFile, systemPrompt) => {
    try {
      const formData = new FormData();
      formData.append('AudioFile', audioFile);
      formData.append('SystemPrompt', systemPrompt);

      const response = await api.post('/AI/transcribe', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Transcribe error:', error);
      console.error('Error details:', error.response);
      return {
        success: false,
        error: error.response?.data?.message || error.response?.data || error.message || 'Failed to transcribe audio',
      };
    }
  },

  // POST process command
  processCommand: async (command, systemPrompt) => {
    try {
      const response = await api.post('/AI/process-command', {
        command,
        systemPrompt,
      });
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Process command error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to process command',
      };
    }
  },

  // POST execute function
  execute: async (functionName, parameters) => {
    try {
      const response = await api.post('/AI/execute', {
        function: functionName,
        parameters,
      });
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Execute error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to execute function',
      };
    }
  },
};

export default aiService;