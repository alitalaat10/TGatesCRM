import { api } from './authService';

export const roleService = {
  // Get all roles with permissions
  getAllRoles: async () => {
    try {
      const response = await api.get('/Roles');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error fetching roles:', error);
      return { 
        success: false, 
        error: error.response?.data?.message || 'Failed to fetch roles' 
      };
    }
  },

  // Get all available permissions
  getAllPermissions: async () => {
    try {
      const response = await api.get('/Roles/AllPermissions');
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error fetching permissions:', error);
      return { 
        success: false, 
        error: error.response?.data?.message || 'Failed to fetch permissions' 
      };
    }
  },

  // Create new role
  createRole: async (roleName) => {
    try {
      const response = await api.post('/Roles', JSON.stringify(roleName), {
        headers: { 'Content-Type': 'application/json' }
      });
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error creating role:', error);
      return { 
        success: false, 
        error: error.response?.data || 'Failed to create role' 
      };
    }
  },

  // Update role name
  updateRole: async (roleId, newRoleName) => {
    try {
      const response = await api.put(`/Roles/${roleId}`, JSON.stringify(newRoleName), {
        headers: { 'Content-Type': 'application/json' }
      });
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error updating role:', error);
      return { 
        success: false, 
        error: error.response?.data || 'Failed to update role' 
      };
    }
  },

  // Update role permissions
  updateRolePermissions: async (roleId, permissions) => {
    try {
      const response = await api.put(`/Roles/EditRolePermissions/${roleId}`, permissions);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error updating role permissions:', error);
      return { 
        success: false, 
        error: error.response?.data || 'Failed to update role permissions' 
      };
    }
  },

  // Delete role
  deleteRole: async (roleId) => {
    try {
      const response = await api.delete(`/Roles/${roleId}`);
      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error deleting role:', error);
      return { 
        success: false, 
        error: error.response?.data || 'Failed to delete role' 
      };
    }
  }
};