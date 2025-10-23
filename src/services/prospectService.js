// src/services/prospectService.js
import { api } from './authService';

const prospectService = {
  // GET all prospects
  getAllProspects: async () => {
    try {
      const response = await api.get('/Prospects');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get prospects error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch prospects',
      };
    }
  },

  // GET prospect by ID
  getProspectById: async (id) => {
    try {
      const response = await api.get(`/Prospects/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get prospect by ID error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch prospect',
      };
    }
  },

  // POST create new prospect
  createProspect: async (prospectData) => {
  try {
    console.log('Raw prospect data received:', prospectData);
    
    // Transform frontend data to match backend ProspectDto
    const dto = {
      prospectType: getTypeEnumValue(prospectData.prospectType),
      name: prospectData.name,
      phoneNumber: prospectData.phoneNumber,
      email: prospectData.email || null,
      address: prospectData.address || null,
      jobTitle: prospectData.jobTitle || null,
      prospectSourceId: parseInt(prospectData.prospectSourceId),
      prospectSubject: prospectData.prospectSubject, // ✅ This should now be correct
      budgetRangeId: parseInt(prospectData.budgetRangeId),
      status: getStatusEnumValue(prospectData.status),
      note: prospectData.note || null,
      nextFollowUpDate: prospectData.nextFollowUpDate || null,
      leadId: prospectData.leadId ? parseInt(prospectData.leadId) : null
    };

    console.log('Sending prospect DTO to backend:', dto);

    const response = await api.post('/Prospects', dto);
    console.log('Prospect creation successful:', response.data);
    return { success: true, data: response.data };
  } catch (error) {
    console.error('Create prospect error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      headers: error.response?.headers
    });
    return {
      success: false,
      error: error.response?.data?.message || error.response?.data || error.message || 'Failed to create prospect',
    };
  }
},

  // PUT update prospect
  updateProspect: async (id, prospectData) => {
    try {
      const dto = {
        prospectType: getTypeEnumValue(prospectData.prospectType),
        name: prospectData.name,
        phoneNumber: prospectData.phoneNumber,
        email: prospectData.email || null,
        address: prospectData.address || null,
        jobTitle: prospectData.jobTitle || null,
        prospectSourceId: parseInt(prospectData.prospectSourceId),
        prospectSubject: prospectData.opportunitySubject || prospectData.prospectSubject,
        budgetRangeId: parseInt(prospectData.budgetRangeId),
        status: getStatusEnumValue(prospectData.status),
        note: prospectData.note || null,
        nextFollowUpDate: prospectData.nextFollowUpDate || null,
        leadId: prospectData.leadId ? parseInt(prospectData.leadId) : null
      };

      const response = await api.put(`/Prospects/${id}`, dto);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Update prospect error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update prospect',
      };
    }
  },

  // DELETE prospect
  deleteProspect: async (id) => {
    try {
      const response = await api.delete(`/Prospects/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Delete prospect error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete prospect',
      };
    }
  },
};

// Helper Functions for Enum Conversion

// Convert Type string to enum value (Frontend → Backend)
const getTypeEnumValue = (typeString) => {
  const typeMap = {
    'Individual': 1,
    'Organization': 2
  };
  return typeMap[typeString] || 1;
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
    'Pending': 1,
    'Disqualified': 2,
    'Qualified': 3
  };
  return statusMap[statusString] || 1;
};

// Convert Status enum value to string (Backend → Frontend)
export const getStatusStringFromEnum = (enumValue) => {
  const statusMap = {
    1: 'Pending',
    2: 'Disqualified',
    3: 'Qualified'
  };
  return statusMap[enumValue] || 'Pending';
};

export default prospectService;