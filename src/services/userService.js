import { api } from './authService';

export const userService = {
  // Get all users
  getAllUsers: async () => {
    try {
      const response = await api.get('/Users');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error fetching users:', error);
      return { 
        success: false, 
        error: error.response?.data?.message || 'Failed to fetch users' 
      };
    }
  },

  // Add new user
  addUser: async (userData) => {
    try {
      const response = await api.post('/Users', userData);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error adding user:', error);
      return { 
        success: false, 
        error: error.response?.data?.message || 'Failed to add user' 
      };
    }
  },

  // Update user roles
  updateUserRoles: async (userId, roleNames) => {
    try {
      const response = await api.put(`/Users/${userId}`, roleNames);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error updating user roles:', error);
      return { 
        success: false, 
        error: error.response?.data || 'Failed to update user roles' 
      };
    }
  },

  // Note: Your backend doesn't have delete endpoint, but if you add it:
  deleteUser: async (userId) => {
    try {
      const response = await api.delete(`/Users/${userId}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error deleting user:', error);
      return { 
        success: false, 
        error: error.response?.data?.message || 'Failed to delete user' 
      };
    }
  }
};