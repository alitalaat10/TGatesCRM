// src/services/sourceService.js
import { api } from './authService';

const sourceService = {
  // GET all sources
  getAllSources: async () => {
    try {
      const response = await api.get('/Sources');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get sources error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch sources',
      };
    }
  },

  // GET source by ID
  getSourceById: async (id) => {
    try {
      const response = await api.get(`/Sources/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get source by ID error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch source',
      };
    }
  },

  // POST create new source
  createSource: async (sourceData) => {
    try {
      const response = await api.post('/Sources', sourceData);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Create source error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to create source',
      };
    }
  },

  // PUT update source
  updateSource: async (id, sourceData) => {
    try {
      const response = await api.put(`/Sources/${id}`, sourceData);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Update source error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update source',
      };
    }
  },

  // DELETE source
  deleteSource: async (id) => {
    try {
      const response = await api.delete(`/Sources/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Delete source error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete source',
      };
    }
  },
};

export default sourceService;