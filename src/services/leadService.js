// src/services/leadService.js
import { api } from './authService';

const leadService = {
  // GET all leads
  getAllLeads: async () => {
    try {
      const response = await api.get('/Leads');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get leads error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch leads',
      };
    }
  },

  // GET lead by ID
  getLeadById: async (id) => {
    try {
      const response = await api.get(`/Leads/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get lead by ID error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch lead',
      };
    }
  },

  // POST create new lead
  createLead: async (leadData) => {
    try {
      // Transform frontend data to match backend LeadDto
      const dto = {
        leadType: getTypeEnumValue(leadData.leadType), // Convert to 1 or 2
        name: leadData.name,
        phoneNumber: leadData.phoneNumber,
        email: leadData.email || null,
        leadSourceId: parseInt(leadData.leadSourceId), // Convert to int
        status: getStatusEnumValue(leadData.status), // Convert to 1-4
        note: leadData.note || null,
        nextFollowUpDate: leadData.nextFollowUpDate || null
      };

      const response = await api.post('/Leads', dto);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Create lead error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to create lead',
      };
    }
  },

  // PUT update lead
  updateLead: async (id, leadData) => {
    try {
      // Transform frontend data to match backend LeadDto
      const dto = {
        leadType: getTypeEnumValue(leadData.leadType),
        name: leadData.name,
        phoneNumber: leadData.phoneNumber,
        email: leadData.email || null,
        leadSourceId: parseInt(leadData.leadSourceId),
        status: getStatusEnumValue(leadData.status),
        note: leadData.note || null,
        nextFollowUpDate: leadData.nextFollowUpDate || null
      };

      const response = await api.put(`/Leads/${id}`, dto);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Update lead error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update lead',
      };
    }
  },

  // DELETE lead
  deleteLead: async (id) => {
    try {
      const response = await api.delete(`/Leads/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Delete lead error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete lead',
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
    'New': 1,
    'Contacted': 2,
    'Disqualified': 3,
    'Qualified': 4
  };
  return statusMap[statusString] || 1; // Default to New
};

// Convert Status enum value to string (Backend → Frontend)
export const getStatusStringFromEnum = (enumValue) => {
  const statusMap = {
    1: 'New',
    2: 'Contacted',
    3: 'Disqualified',
    4: 'Qualified'
  };
  return statusMap[enumValue] || 'New';
};

export default leadService;