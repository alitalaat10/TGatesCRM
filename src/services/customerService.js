// src/services/customerService.js
import { api } from './authService';

const customerService = {
  // GET all customers
  getAllCustomers: async () => {
    try {
      const response = await api.get('/Customers');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get customers error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch customers',
      };
    }
  },

  // GET customer by ID
  getCustomerById: async (id) => {
    try {
      const response = await api.get(`/Customers/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get customer by ID error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch customer',
      };
    }
  },

  // POST create new customer
  createCustomer: async (customerData) => {
    try {
      // Transform frontend data to match backend CustomerDto
      const dto = {
        customerType: getTypeEnumValue(customerData.type),
        name: customerData.name,
        phoneNumber: customerData.phoneNumber,
        email: customerData.email || null,
        jobTitle: customerData.jobTitle || null,
        birthdate: customerData.birthdate || null,
        customerSourceId: parseInt(customerData.customerSourceId),
        // Always include salesQuotationId - set to null if empty
        salesQuotationId: customerData.salesQuotationId && customerData.salesQuotationId !== '' 
          ? parseInt(customerData.salesQuotationId) 
          : null
      };

      console.log('Sending customer data:', dto); // Debug log

      const response = await api.post('/Customers', dto);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Create customer error:', error);
      console.error('Error response:', error.response?.data); // More detailed error
      return {
        success: false,
        error: error.response?.data?.message || error.response?.data || error.message || 'Failed to create customer',
      };
    }
  },

  // PUT update customer
  updateCustomer: async (id, customerData) => {
    try {
      // Transform frontend data to match backend CustomerDto
      const dto = {
        customerType: getTypeEnumValue(customerData.type),
        name: customerData.name,
        phoneNumber: customerData.phoneNumber,
        email: customerData.email || null,
        jobTitle: customerData.jobTitle || null,
        birthdate: customerData.birthdate || null,
        customerSourceId: parseInt(customerData.customerSourceId),
        // Always include salesQuotationId - set to null if empty
        salesQuotationId: customerData.salesQuotationId && customerData.salesQuotationId !== '' 
          ? parseInt(customerData.salesQuotationId) 
          : null
      };

      console.log('Updating customer data:', dto); // Debug log

      const response = await api.put(`/Customers/${id}`, dto);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Update customer error:', error);
      console.error('Error response:', error.response?.data); // More detailed error
      return {
        success: false,
        error: error.response?.data?.message || error.response?.data || error.message || 'Failed to update customer',
      };
    }
  },

  // DELETE customer
  deleteCustomer: async (id) => {
    try {
      const response = await api.delete(`/Customers/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Delete customer error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete customer',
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
    'Corporate': 1 // Map Corporate to Individual since backend only has Individual/Organization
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



export default customerService;