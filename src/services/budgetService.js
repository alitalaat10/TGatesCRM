// src/services/budgetService.js
import { api } from './authService';

const budgetService = {
  // GET all budgets
  getAllBudgets: async () => {
    try {
      const response = await api.get('/Budgets');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get budgets error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch budgets',
      };
    }
  },

  // GET budget by ID
  getBudgetById: async (id) => {
    try {
      const response = await api.get(`/Budgets/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Get budget by ID error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to fetch budget',
      };
    }
  },

  // POST create new budget
  createBudget: async (budgetData) => {
    try {
      const response = await api.post('/Budgets', budgetData);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Create budget error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to create budget',
      };
    }
  },

  // PUT update budget
  updateBudget: async (id, budgetData) => {
    try {
      const response = await api.put(`/Budgets/${id}`, budgetData);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Update budget error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to update budget',
      };
    }
  },

  // DELETE budget
  deleteBudget: async (id) => {
    try {
      const response = await api.delete(`/Budgets/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Delete budget error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Failed to delete budget',
      };
    }
  },
};

export default budgetService;