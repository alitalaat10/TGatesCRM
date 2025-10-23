// src/services/salesQuotationService.js
import { api } from './authService';

const salesQuotationService = {
  // GET all sales quotations
  getAllSalesQuotations: async () => {
    try {
      const response = await api.get('/SalesQuotations');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get sales quotations error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch sales quotations',
      };
    }
  },

  // GET sales quotation by ID
  getSalesQuotationById: async (id) => {
    try {
      const response = await api.get(`/SalesQuotations/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get sales quotation by ID error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch sales quotation',
      };
    }
  },

  // POST create new sales quotation
  createSalesQuotation: async (salesQuotationData) => {
    try {
      // Transform frontend data to match backend SalesQuotationDto
      const dto = {
        salesQuotationType: getTypeEnumValue(salesQuotationData.salesQuotationType),
        name: salesQuotationData.name,
        phoneNumber: salesQuotationData.phoneNumber,
        email: salesQuotationData.email || null,
        address: salesQuotationData.address || null,
        jobTitle: salesQuotationData.jobTitle || null,
        salesQuotationSourceId: parseInt(salesQuotationData.salesQuotationSourceId),
        salesQuotationSubject: salesQuotationData.salesQuotationSubject,
        note: salesQuotationData.note || null,
        opportunityId: parseInt(salesQuotationData.opportunityId)
      };

      const response = await api.post('/SalesQuotations', dto);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Create sales quotation error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to create sales quotation',
      };
    }
  },

  // PUT update sales quotation
  updateSalesQuotation: async (id, salesQuotationData) => {
    try {
      // Transform frontend data to match backend SalesQuotationDto
      const dto = {
        salesQuotationType: getTypeEnumValue(salesQuotationData.salesQuotationType),
        name: salesQuotationData.name,
        phoneNumber: salesQuotationData.phoneNumber,
        email: salesQuotationData.email || null,
        address: salesQuotationData.address || null,
        jobTitle: salesQuotationData.jobTitle || null,
        salesQuotationSourceId: parseInt(salesQuotationData.salesQuotationSourceId),
        salesQuotationSubject: salesQuotationData.salesQuotationSubject,
        note: salesQuotationData.note || null,
        opportunityId: parseInt(salesQuotationData.opportunityId)
      };

      const response = await api.put(`/SalesQuotations/${id}`, dto);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Update sales quotation error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update sales quotation',
      };
    }
  },

  // DELETE sales quotation
  deleteSalesQuotation: async (id) => {
    try {
      const response = await api.delete(`/SalesQuotations/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Delete sales quotation error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete sales quotation',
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

export default salesQuotationService;