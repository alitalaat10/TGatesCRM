// src/services/opportunityService.js
import { api } from './authService';

const opportunityService = {
  // GET all opportunities
  getAllOpportunities: async () => {
    try {
      const response = await api.get('/Opportunities');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get opportunities error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch opportunities',
      };
    }
  },

  // GET opportunity by ID
  getOpportunityById: async (id) => {
    try {
      const response = await api.get(`/Opportunities/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get opportunity by ID error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch opportunity',
      };
    }
  },

  // POST create new opportunity
  createOpportunity: async (opportunityData) => {
    try {
      // Transform frontend data to match backend OpportunityDto
      const dto = {
        opportunityType: getTypeEnumValue(opportunityData.opportunityType), // Convert to 1 or 2
        name: opportunityData.name,
        phoneNumber: opportunityData.phoneNumber,
        email: opportunityData.email || null,
        address: opportunityData.address || null,
        jobTitle: opportunityData.jobTitle || null,
        opportunitySourceId: parseInt(opportunityData.opportunitySourceId), // Convert to int
        opportunitySubject: opportunityData.opportunitySubject,
        budgetRangeId: parseInt(opportunityData.budgetRangeId), // Convert to int
        status: getStatusEnumValue(opportunityData.status), // Convert to 1-3
        note: opportunityData.note || null,
        nextFollowUpDate: opportunityData.nextFollowUpDate || null,
        prospectId: opportunityData.prospectId ? parseInt(opportunityData.prospectId) : null
      };

      const response = await api.post('/Opportunities', dto);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Create opportunity error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to create opportunity',
      };
    }
  },

  // PUT update opportunity
  updateOpportunity: async (id, opportunityData) => {
    try {
      // Transform frontend data to match backend OpportunityDto
      const dto = {
        opportunityType: getTypeEnumValue(opportunityData.opportunityType),
        name: opportunityData.name,
        phoneNumber: opportunityData.phoneNumber,
        email: opportunityData.email || null,
        address: opportunityData.address || null,
        jobTitle: opportunityData.jobTitle || null,
        opportunitySourceId: parseInt(opportunityData.opportunitySourceId),
        opportunitySubject: opportunityData.opportunitySubject,
        budgetRangeId: parseInt(opportunityData.budgetRangeId),
        status: getStatusEnumValue(opportunityData.status),
        note: opportunityData.note || null,
        nextFollowUpDate: opportunityData.nextFollowUpDate || null,
        prospectId: opportunityData.prospectId ? parseInt(opportunityData.prospectId) : null
      };

      const response = await api.put(`/Opportunities/${id}`, dto);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Update opportunity error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update opportunity',
      };
    }
  },

  // DELETE opportunity
  deleteOpportunity: async (id) => {
    try {
      const response = await api.delete(`/Opportunities/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Delete opportunity error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete opportunity',
      };
    }
  },
};

// Helper Functions for Enum Conversion

// Convert Type string to enum value (Frontend → Backend)
const getTypeEnumValue = (typeString) => {
  const typeMap = {
    'Individual': 1,
    'Organization': 2,
    'Corporate': 2  // Alias for Organization
  };
  return typeMap[typeString] || 1; // Default to Individual
};

// Convert Type enum value to string (Backend → Frontend)
export const getTypeStringFromEnum = (enumValue) => {
  const typeMap = {
    1: 'Individual',
    2: 'Organization'
  };
  return typeMap[enumValue] || 'Individual';
};

// Convert Status string to enum value (Frontend → Backend)
const getStatusEnumValue = (statusString) => {
  const statusMap = {
    'Postponed': 1,
    'Won': 2,
    'Lost': 3
  };
  return statusMap[statusString] || 1; // Default to Postponed
};

// Convert Status enum value to string (Backend → Frontend)
export const getStatusStringFromEnum = (enumValue) => {
  const statusMap = {
    1: 'Postponed',
    2: 'Won',
    3: 'Lost'
  };
  return statusMap[enumValue] || 'Postponed';
};

export default opportunityService;