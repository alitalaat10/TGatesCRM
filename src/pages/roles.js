import React, { useState, useEffect, useRef, useCallback } from 'react';
import './roles.css';
import { roleService } from '../services/roleService';
import aiService from '../services/aiService';
import { getRoles } from '@testing-library/dom';

function Roles() {
  // Default visible columns
  const defaultVisibleColumns = {
    roleId: true,
    roleName: true,
    createdDate: false,
    createdBy: false,
    modifiedDate: false,
    modifiedBy: false
  };

  // Initial new role data
  const initialNewRole = {
    id: '',
    roleName: '',
    createdDate: new Date().toISOString().split('T')[0],
    createdBy: 'Current User',
    modifiedDate: '',
    modifiedBy: ''
  };
const AI_SYSTEM_PROMPT = "@\"You are a function calling assistant. Analyze the user input and determine which function to call.\n\nFunctions available:\n- AddRole - for adding roles\n- UpdateRole - for updating role name\n- GetAllRoles - for retrieving all Roles\n- DeleteRole - for deleting roles\n- GetAllPermissions - for retrieving all permissions\n- UpdateRolePermissions - for updating role permissions\n\nReturn ONLY a JSON object like:\n{\"function\": \"FunctionName\", \"parameters\": {\"param1\": \"value1\"}}\n\nExamples:\n'add role with name SalesManager' -> {\"function\": \"AddRole\", \"parameters\": {\"name\":\"SalesManager\"}}\n\n'update role id 2 name to SalesExecutive' -> {\"function\": \"UpdateRole\", \"parameters\": {\"roleid\":\"2\",\"name\":\"SalesExecutive\"}}\n\n'delete role with id 4' -> {\"function\": \"DeleteRole\", \"parameters\": {\"roleid\":\"4\"}}\n\n'get all roles' -> {\"function\": \"GetAllRoles\", \"parameters\": {}}\n\n'get all permissions' -> {\"function\": \"GetAllPermissions\", \"parameters\": {}}\n\n'update role permissions for role id 3 with permissions CreateLead,DeleteLead,GetAllLeads' -> {\"function\": \"UpdateRolePermissions\", \"parameters\": {\"roleid\":\"3\",\"permissions\":\"CreateLead,DeleteLead,GetAllLeads\"}}\""
;
  // Column definitions with default widths
  const initialColumnDefinitions = [
    { key: 'roleId', label: 'Role ID', sortable: true, width: 120 },
    { key: 'roleName', label: 'Role Name', sortable: true, width: 200 },
    { key: 'createdDate', label: 'Created Date', sortable: true, width: 130 },
    { key: 'createdBy', label: 'Created By', sortable: true, width: 150 },
    { key: 'modifiedDate', label: 'Modified Date', sortable: true, width: 130 },
    { key: 'modifiedBy', label: 'Modified By', sortable: true, width: 150 }
  ];

  // State Management
  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns);
  const [columnDefinitions, setColumnDefinitions] = useState(initialColumnDefinitions);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  const [isAIPopupOpen, setIsAIPopupOpen] = useState(false);
  const [isColumnMenuOpen, setIsColumnMenuOpen] = useState(false);
  const [command, setCommand] = useState('');
  const [filters, setFilters] = useState({});
  const [searchTerms, setSearchTerms] = useState({});
  const [openFilter, setOpenFilter] = useState(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [editingData, setEditingData] = useState({});
  const [newRole, setNewRole] = useState(initialNewRole);
  const [roles, setRoles] = useState([]);
  const [draggedColumn, setDraggedColumn] = useState(null);
  const [isResizing, setIsResizing] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [rolePermissions, setRolePermissions] = useState({});
  const [availablePermissions, setAvailablePermissions] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSavingPermissions, setIsSavingPermissions] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
const [mediaRecorder, setMediaRecorder] = useState(null);
const [audioChunks, setAudioChunks] = useState([]);
const [isProcessing, setIsProcessing] = useState(false);
const [aiResponse, setAiResponse] = useState(null);


  const filterButtonRefs = useRef({});
  const columnMenuRef = useRef(null);
  const tableRef = useRef(null);
  const headerCellRefs = useRef({});

  // Available pages from sidebar
  const availablePages = [
    { id: 'dashboard', name: 'Dashboard', category: 'CRM' },
    { id: 'leads', name: 'Leads', category: 'Relationships' },
    { id: 'prospects', name: 'Prospects', category: 'Relationships' },
    { id: 'opportunities', name: 'Opportunities', category: 'Relationships' },
    { id: 'sales-quotation', name: 'Sales Quotation', category: 'Sales' },
    { id: 'sales-invoices', name: 'Sales Invoices', category: 'Sales' },
    { id: 'all-customers', name: 'All Customers', category: 'Customers' },
    { id: 'sources', name: 'Sources', category: 'Setup' },
    { id: 'budget-ranges', name: 'Budget Ranges', category: 'Setup' },
    { id: 'users', name: 'Users', category: 'Security' }
  ];

  // Helper function to map page IDs to module names (matching .NET backend)
  const getModuleName = (pageId) => {
    const mapping = {
      'dashboard': 'Dashboard',
      'leads': 'Leads',
      'prospects': 'Prospects',
      'opportunities': 'Opportunities',
      'sales-quotation': 'SalesQuotations',
      'sales-invoices': 'SalesInvoices',
      'all-customers': 'Customers',
      'sources': 'Sources',
      'budget-ranges': 'BudgetRanges',
      'users': 'Users',
      'roles': 'Roles'
    };
    return mapping[pageId] || pageId;
  };

  // Fetch data from API on component mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoadingData(true);
      try {
        // Fetch roles
        const rolesResult = await roleService.getAllRoles();
        if (rolesResult.success) {
          // Transform backend data to match frontend structure
          const transformedRoles = rolesResult.data.map(role => ({
            id: role.id,
            roleName: role.name,
            createdDate: new Date().toISOString().split('T')[0],
            createdBy: 'System',
            modifiedDate: '',
            modifiedBy: ''
          }));
          setRoles(transformedRoles);

          // Initialize permissions for each role
          const initialPerms = {};
          rolesResult.data.forEach(role => {
            const rolePerms = {};
            availablePages.forEach(page => {
              const moduleName = getModuleName(page.id);
              const hasView = role.permissions.includes(`Permissions.${moduleName}.View`);
              const hasCreate = role.permissions.includes(`Permissions.${moduleName}.Create`);
              const hasUpdate = role.permissions.includes(`Permissions.${moduleName}.Edit`);
              const hasDelete = role.permissions.includes(`Permissions.${moduleName}.Delete`);

              rolePerms[page.id] = {
                enabled: hasView || hasCreate || hasUpdate || hasDelete,
                read: hasView,
                create: hasCreate,
                update: hasUpdate,
                delete: hasDelete
              };
            });
            initialPerms[role.id] = rolePerms;
          });
          setRolePermissions(initialPerms);
        } else {
          alert('Failed to fetch roles: ' + rolesResult.error);
        }

        // Fetch all available permissions
        const permsResult = await roleService.getAllPermissions();
        if (permsResult.success) {
          setAvailablePermissions(permsResult.data);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        alert('An error occurred while fetching data');
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initialize filters and search terms
  useEffect(() => {
    const initialFilters = {};
    const initialSearchTerms = {};

    columnDefinitions.forEach(col => {
      initialFilters[col.key] = [];
      initialSearchTerms[col.key] = '';
    });

    setFilters(initialFilters);
    setSearchTerms(initialSearchTerms);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Get unique values for filtering
  const getUniqueValues = useCallback((key) => {
    const actualKey = key === 'roleId' ? 'id' : key;
    const values = roles
      .map(role => role[actualKey]?.toString() || '')
      .filter(val => val !== '');
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [roles]);

  // Get filtered options based on search
  const getFilteredOptions = useCallback((column) => {
    const allOptions = getUniqueValues(column);
    const searchTerm = searchTerms[column]?.toLowerCase() || '';
    return searchTerm
      ? allOptions.filter(option => option.toLowerCase().includes(searchTerm))
      : allOptions;
  }, [getUniqueValues, searchTerms]);

  // Sorting functionality
  const handleSort = (columnKey) => {
    let direction = 'asc';
    if (sortConfig.key === columnKey && sortConfig.direction === 'asc') {
      direction = 'desc';
    } else if (sortConfig.key === columnKey && sortConfig.direction === 'desc') {
      direction = null;
    }
    setSortConfig({ key: columnKey, direction });
  };

  // Get sorted and filtered roles
  const getSortedAndFilteredRoles = () => {
    let filtered = roles.filter(role => {
      return Object.keys(filters).every(key => {
        if (filters[key].length === 0) return true;
        const value = key === 'roleId' ? role.id : role[key];
        return filters[key].includes(value);
      });
    });

    if (sortConfig.direction) {
      filtered.sort((a, b) => {
        const aValue = sortConfig.key === 'roleId' ? a.id : a[sortConfig.key];
        const bValue = sortConfig.key === 'roleId' ? b.id : b[sortConfig.key];

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  };

  const filteredRoles = getSortedAndFilteredRoles();
  const totalLines = filteredRoles.length + (isCreating ? 1 : 0);

  // Filter handlers
  const handleFilterChange = (column, value) => {
    setFilters(prev => {
      const currentFilters = prev[column] || [];
      const newFilters = currentFilters.includes(value)
        ? currentFilters.filter(item => item !== value)
        : [...currentFilters, value];
      return { ...prev, [column]: newFilters };
    });
  };

  const handleSearchChange = (column, value) => {
    setSearchTerms(prev => ({ ...prev, [column]: value }));
  };

  const handleSelectAll = (column) => {
    const filteredOptions = getFilteredOptions(column);
    setFilters(prev => ({
      ...prev,
      [column]: [...new Set([...(prev[column] || []), ...filteredOptions])]
    }));
  };

  const handleClearAll = (column) => {
    setFilters(prev => ({ ...prev, [column]: [] }));
  };

  const toggleFilter = (column) => {
    if (openFilter === column) {
      setOpenFilter(null);
      setSearchTerms(prev => ({ ...prev, [column]: '' }));
    } else {
      setOpenFilter(column);
      setSearchTerms(prev => ({ ...prev, [column]: '' }));

      // Calculate dropdown position
      setTimeout(() => {
        if (filterButtonRefs.current[column]) {
          const rect = filterButtonRefs.current[column].getBoundingClientRect();
          setDropdownPosition({
            top: rect.bottom + window.scrollY + 8,
            left: rect.right - 240
          });
        }
      }, 0);
    }
  };

  // Column visibility handlers
  const toggleColumnMenu = () => {
    setIsColumnMenuOpen(!isColumnMenuOpen);
  };

  const toggleColumnVisibility = (columnKey) => {
    setVisibleColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey]
    }));
  };

  const showAllColumns = () => {
    const allVisible = {};
    Object.keys(visibleColumns).forEach(key => {
      allVisible[key] = true;
    });
    setVisibleColumns(allVisible);
  };

  const hideAllColumns = () => {
    const allHidden = {};
    Object.keys(visibleColumns).forEach(key => {
      allHidden[key] = false;
    });
    setVisibleColumns(allHidden);
  };

  // Column reordering handlers
  const handleDragStart = (e, columnKey) => {
    setDraggedColumn(columnKey);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', columnKey);

    // Add visual feedback
    setTimeout(() => {
      e.target.classList.add('dragging');
    }, 0);
  };

  const handleDragOver = (e, columnKey) => {
    e.preventDefault();
    if (!draggedColumn || draggedColumn === columnKey) return;
    e.dataTransfer.dropEffect = 'move';

    // Add visual feedback for drop target
    const targetElement = e.currentTarget;
    targetElement.classList.add('drag-over');
  };

  const handleDragLeave = (e, columnKey) => {
    // Remove visual feedback
    const targetElement = e.currentTarget;
    targetElement.classList.remove('drag-over');
  };

  const handleDrop = (e, targetColumnKey) => {
    e.preventDefault();
    if (!draggedColumn || draggedColumn === targetColumnKey) return;

    const currentColumns = [...columnDefinitions];
    const draggedIndex = currentColumns.findIndex(col => col.key === draggedColumn);
    const targetIndex = currentColumns.findIndex(col => col.key === targetColumnKey);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const [movedColumn] = currentColumns.splice(draggedIndex, 1);
    currentColumns.splice(targetIndex, 0, movedColumn);

    setColumnDefinitions(currentColumns);

    // Remove visual feedback
    e.currentTarget.classList.remove('drag-over');
    document.querySelectorAll('.dragging').forEach(el => {
      el.classList.remove('dragging');
    });

    setDraggedColumn(null);
  };

  const handleDragEnd = (e) => {
    // Clean up visual feedback
    document.querySelectorAll('.dragging, .drag-over').forEach(el => {
      el.classList.remove('dragging', 'drag-over');
    });
    setDraggedColumn(null);
  };

  // Column width adjustment
  const handleResizeStart = (e, columnKey) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const column = columnDefinitions.find(col => col.key === columnKey);
    if (!column) return;

    const startWidth = column.width;
    setIsResizing(true);

    const handleResizeMove = (moveEvent) => {
      const currentX = moveEvent.clientX;
      const diff = currentX - startX;
      const newWidth = Math.max(50, startWidth + diff);

      setColumnDefinitions(prev =>
        prev.map(col =>
          col.key === columnKey ? { ...col, width: newWidth } : col
        )
      );
    };

    const handleResizeEnd = () => {
      document.removeEventListener('mousemove', handleResizeMove);
      document.removeEventListener('mouseup', handleResizeEnd);
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleResizeMove);
    document.addEventListener('mouseup', handleResizeEnd);
  };

  // Auto-fit column width on double click
  const handleResizeHandleDoubleClick = (e, columnKey) => {
    e.preventDefault();
    e.stopPropagation();

    const column = columnDefinitions.find(col => col.key === columnKey);
    if (!column) return;

    // Calculate the maximum content width for this column
    let maxContentWidth = column.width; // Start with current width

    // Check header content width
    const headerCell = headerCellRefs.current[columnKey];
    if (headerCell) {
      const headerWidth = headerCell.scrollWidth;
      maxContentWidth = Math.max(maxContentWidth, headerWidth);
    }

    // Check data content width for all rows
    filteredRoles.forEach(role => {
      const value = column.key === 'roleId' ? role.id : role[column.key];
      if (value) {
        // Create a temporary span to measure text width
        const tempSpan = document.createElement('span');
        tempSpan.style.cssText = `
          position: absolute;
          visibility: hidden;
          font-size: 0.8rem;
          font-family: inherit;
          white-space: nowrap;
          padding: 0.75rem 1rem;
        `;
        tempSpan.textContent = value.toString();
        document.body.appendChild(tempSpan);
        const contentWidth = tempSpan.scrollWidth;
        document.body.removeChild(tempSpan);

        maxContentWidth = Math.max(maxContentWidth, contentWidth);
      }
    });

    // Add some padding and set minimum width
    const newWidth = Math.max(50, maxContentWidth + 20);

    setColumnDefinitions(prev =>
      prev.map(col =>
        col.key === columnKey ? { ...col, width: newWidth } : col
      )
    );
  };

  // Row selection
  const handleSelectRow = (roleId) => {
    setSelectedRows(prev =>
      prev.includes(roleId)
        ? prev.filter(id => id !== roleId)
        : [...prev, roleId]
    );
  };

  // Handle role click to show permissions
  const handleRoleClick = (roleId) => {
    if (isEditing || isCreating) return; // Don't allow clicking during edit/create mode

    if (selectedRole === roleId) {
      setSelectedRole(null); // Deselect if clicking the same role
    } else {
      setSelectedRole(roleId);
      // Initialize permissions for this role if not exists
      if (!rolePermissions[roleId]) {
        const initialPerms = {};
        availablePages.forEach(page => {
          initialPerms[page.id] = {
            enabled: false,
            read: false,
            create: false,
            update: false,
            delete: false
          };
        });
        setRolePermissions(prev => ({ ...prev, [roleId]: initialPerms }));
      }
    }
  };

  // Toggle page access for a role
  const togglePageAccess = (roleId, pageId) => {
    setRolePermissions(prev => {
      const rolePerms = prev[roleId] || {};
      const pagePerms = rolePerms[pageId] || { enabled: false, read: false, create: false, update: false, delete: false };

      const newEnabled = !pagePerms.enabled;
      return {
        ...prev,
        [roleId]: {
          ...rolePerms,
          [pageId]: {
            ...pagePerms,
            enabled: newEnabled,
            // If disabling, uncheck all permissions
            read: newEnabled ? pagePerms.read : false,
            create: newEnabled ? pagePerms.create : false,
            update: newEnabled ? pagePerms.update : false,
            delete: newEnabled ? pagePerms.delete : false
          }
        }
      };
    });
  };

  // Toggle specific permission for a page
  const togglePermission = (roleId, pageId, permissionType) => {
    setRolePermissions(prev => {
      const rolePerms = prev[roleId] || {};
      const pagePerms = rolePerms[pageId] || { enabled: false, read: false, create: false, update: false, delete: false };

      return {
        ...prev,
        [roleId]: {
          ...rolePerms,
          [pageId]: {
            ...pagePerms,
            [permissionType]: !pagePerms[permissionType]
          }
        }
      };
    });
  };

  // Save permissions to backend
  const handleSavePermissions = async () => {
    if (!selectedRole) return;

    setIsSavingPermissions(true);
    try {
      const rolePerms = rolePermissions[selectedRole];
      const permissionsToSave = [];

      // Build permissions array based on checkboxes
      Object.keys(rolePerms).forEach(pageId => {
        const perms = rolePerms[pageId];
        const moduleName = getModuleName(pageId);
        
        if (perms.read) permissionsToSave.push(`Permissions.${moduleName}.View`);
        if (perms.create) permissionsToSave.push(`Permissions.${moduleName}.Create`);
        if (perms.update) permissionsToSave.push(`Permissions.${moduleName}.Edit`);
        if (perms.delete) permissionsToSave.push(`Permissions.${moduleName}.Delete`);
      });

      const result = await roleService.updateRolePermissions(selectedRole, permissionsToSave);
      if (result.success) {
        alert('Permissions updated successfully');
      } else {
        alert('Failed to update permissions: ' + result.error);
      }
    } catch (error) {
      console.error('Error saving permissions:', error);
      alert('An error occurred while saving permissions');
    } finally {
      setIsSavingPermissions(false);
    }
  };

  const handleSelectAllRows = () => {
    setSelectedRows(
      selectedRows.length === filteredRoles.length
        ? []
        : filteredRoles.map(role => role.id)
    );
  };

  // CRUD operations
  const handleCreate = () => {
    setIsCreating(true);
    setNewRole({
      ...initialNewRole,
      id: 'NEW-ROLE' // Temporary ID, backend will generate actual ID
    });
  };

  const handleSave = async () => {
    if (isCreating) {
      if (!newRole.roleName?.trim()) {
        alert('Please fill the required field (Role Name)');
        return;
      }

      const result = await roleService.createRole(newRole.roleName);
      if (result.success) {
        // Fetch roles again to get the new role with ID
        const rolesResult = await roleService.getAllRoles();
        if (rolesResult.success) {
          const transformedRoles = rolesResult.data.map(role => ({
            id: role.id,
            roleName: role.name,
            createdDate: new Date().toISOString().split('T')[0],
            createdBy: 'System',
            modifiedDate: '',
            modifiedBy: ''
          }));
          setRoles(transformedRoles);

          // Initialize permissions for new roles
          const initialPerms = {};
          rolesResult.data.forEach(role => {
            if (!rolePermissions[role.id]) {
              const rolePerms = {};
              availablePages.forEach(page => {
                const moduleName = getModuleName(page.id);
                const hasView = role.permissions.includes(`Permissions.${moduleName}.View`);
                const hasCreate = role.permissions.includes(`Permissions.${moduleName}.Create`);
                const hasUpdate = role.permissions.includes(`Permissions.${moduleName}.Edit`);
                const hasDelete = role.permissions.includes(`Permissions.${moduleName}.Delete`);

                rolePerms[page.id] = {
                  enabled: hasView || hasCreate || hasUpdate || hasDelete,
                  read: hasView,
                  create: hasCreate,
                  update: hasUpdate,
                  delete: hasDelete
                };
              });
              initialPerms[role.id] = rolePerms;
            }
          });
          setRolePermissions(prev => ({ ...prev, ...initialPerms }));
        }
        setIsCreating(false);
        setNewRole(initialNewRole);
        alert('Role created successfully');
      } else {
        alert('Failed to create role: ' + result.error);
      }
    } else if (isEditing) {
      const updatePromises = Object.keys(editingData).map(async (roleId) => {
        const editData = editingData[roleId];
        const result = await roleService.updateRole(roleId, editData.roleName);
        if (!result.success) {
          throw new Error(`Failed to update role ${roleId}: ${result.error}`);
        }
      });

      try {
        await Promise.all(updatePromises);
        
        const updatedRoles = roles.map(role => {
          if (editingData[role.id]) {
            return {
              ...role,
              ...editingData[role.id],
              modifiedDate: new Date().toISOString().split('T')[0],
              modifiedBy: 'Current User'
            };
          }
          return role;
        });
        
        setRoles(updatedRoles);
        setIsEditing(false);
        setEditingData({});
        alert('Roles updated successfully');
      } catch (error) {
        alert(error.message);
      }
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewRole(initialNewRole);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingData({});
  };

  const handleNewRoleChange = (field, value) => {
    setNewRole(prev => ({ ...prev, [field]: value }));
  };

  const handleEditingChange = (roleId, field, value) => {
    setEditingData(prev => {
      const current = prev[roleId] || roles.find(role => role.id === roleId);
      return { ...prev, [roleId]: { ...current, [field]: value } };
    });
  };

  const handleEdit = () => {
    if (filteredRoles.length === 0) {
      alert('No roles available to edit');
      return;
    }
    setIsEditing(true);
    const initialEditingData = {};
    filteredRoles.forEach(role => {
      initialEditingData[role.id] = { ...role };
    });
    setEditingData(initialEditingData);
  };

  const handleDelete = async () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one role to delete');
      return;
    }
    
    if (window.confirm(`Are you sure you want to delete ${selectedRows.length} role(s)?`)) {
      try {
        const deletePromises = selectedRows.map(roleId => roleService.deleteRole(roleId));
        const results = await Promise.all(deletePromises);
        
        const failedDeletes = results.filter(r => !r.success);
        if (failedDeletes.length > 0) {
          alert(`Failed to delete ${failedDeletes.length} role(s)`);
        } else {
          alert('Roles deleted successfully');
        }
        
        // Refresh roles list
        const rolesResult = await roleService.getAllRoles();
        if (rolesResult.success) {
          const transformedRoles = rolesResult.data.map(role => ({
            id: role.id,
            roleName: role.name,
            createdDate: new Date().toISOString().split('T')[0],
            createdBy: 'System',
            modifiedDate: '',
            modifiedBy: ''
          }));
          setRoles(transformedRoles);
        }
        setSelectedRows([]);
      } catch (error) {
        console.error('Error deleting roles:', error);
        alert('An error occurred while deleting roles');
      }
    }
  };

  // AI handlers
  const handleAIClick = () => {
  setIsAIPopupOpen(true);
  setAiResponse(null);
  setCommand('');
};

const handleClosePopup = () => {
  setIsAIPopupOpen(false);
  setCommand('');
  setAiResponse(null);
  if (isRecording) {
    stopRecording();
  }
};

const handleSubmitCommand = async () => {
  // Safe type check for command
  const commandText = typeof command === 'string' ? command : '';
  
  if (!commandText.trim()) {
    alert('Please enter a command');
    return;
  }
  
  setIsProcessing(true);
  const result = await aiService.processCommand(commandText, AI_SYSTEM_PROMPT);
  setIsProcessing(false);
  
  if (result.success) {
    setAiResponse(result.data);
  } else {
    alert(`Error: ${result.error}`);
  }
};

const handleVoiceClick = async () => {
  if (isRecording) {
    stopRecording();
  } else {
    startRecording();
  }
};

const startRecording = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data);
      }
    };
    
    recorder.onstop = async () => {
      const audioBlob = new Blob(chunks, { type: 'audio/webm' });
      const audioFile = new File([audioBlob], 'recording.webm', { type: 'audio/webm' });
      
      // Transcribe the audio
      setIsProcessing(true);
      const result = await aiService.transcribe(audioFile, AI_SYSTEM_PROMPT);
      setIsProcessing(false);
      
      if (result.success) {
        // Backend returns function call object directly
        // Set it as AI response, not as command
        setAiResponse(result.data);
        setCommand(''); // Keep command empty or set a descriptive message
      } else {
        alert(`Transcription error: ${result.error}`);
      }
      
      // Stop all tracks
      stream.getTracks().forEach(track => track.stop());
    };
    
    recorder.start();
    setMediaRecorder(recorder);
    setAudioChunks(chunks);
    setIsRecording(true);
  } catch (error) {
    console.error('Error accessing microphone:', error);
    alert('Unable to access microphone. Please check your permissions.');
  }
};

const stopRecording = () => {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
    setIsRecording(false);
  }
};

const handleApproveAI = async () => {
  if (!aiResponse) return;
  
  setIsProcessing(true);
  const result = await aiService.execute(
    aiResponse.function || aiResponse.functionName,
    aiResponse.parameters || {}
  );
  setIsProcessing(false);
  
  if (result.success) {
    alert('Command executed successfully!');
    // Refresh data if needed
    roleService.getAllRoles();
    roleService.getAllPermissions();
    handleClosePopup();
  } else {
    alert(`Execution error: ${result.error}`);
  }
};

const handleCommandKeyPress = (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSubmitCommand();
  }
};

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.filter-dropdown-container')) {
        setOpenFilter(null);
      }
      if (columnMenuRef.current && !columnMenuRef.current.contains(event.target)) {
        setIsColumnMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update dropdown position on scroll/resize
  useEffect(() => {
    const handleScrollOrResize = () => {
      if (openFilter && filterButtonRefs.current[openFilter]) {
        const rect = filterButtonRefs.current[openFilter].getBoundingClientRect();
        setDropdownPosition({
          top: rect.bottom + window.scrollY + 8,
          left: rect.right - 240
        });
      }
    };
    window.addEventListener('scroll', handleScrollOrResize);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [openFilter]);

  // Filter Dropdown Component
  const FilterDropdown = ({ column, label, sortable }) => {
    const allOptions = getUniqueValues(column);
    const filteredOptions = getFilteredOptions(column);
    const isOpen = openFilter === column;
    const selectedCount = (filters[column] || []).length;
    const visibleSelectedCount = filteredOptions.filter(opt =>
      (filters[column] || []).includes(opt)
    ).length;
    const allVisibleSelected = visibleSelectedCount === filteredOptions.length && filteredOptions.length > 0;
    const isSorted = sortConfig.key === column;

    return (
      <div className="filter-dropdown-container">
        <button
          ref={el => filterButtonRefs.current[column] = el}
          className={`filter-button ${selectedCount > 0 || isSorted ? 'filtered' : ''}`}
          onClick={() => toggleFilter(column)}
          type="button"
        >
          <span className="filter-icon">▼</span>
          {selectedCount > 0 && <span className="filter-count">{selectedCount}</span>}
        </button>
        {isOpen && (
          <div
            className="filter-dropdown"
            style={{
              top: `${dropdownPosition.top}px`,
              left: `${dropdownPosition.left}px`
            }}
          >
            <div className="filter-dropdown-header">
              <span>{label}</span>
            </div>

            {sortable && (
              <div className="sort-section">
                <div className="sort-label">Sort:</div>
                <div className="sort-buttons">
                  <button
                    className={`sort-option-btn ${sortConfig.key === column && sortConfig.direction === 'asc' ? 'active' : ''}`}
                    onClick={() => handleSort(column)}
                    type="button"
                  >
                    ↑ A-Z
                  </button>
                  <button
                    className={`sort-option-btn ${sortConfig.key === column && sortConfig.direction === 'desc' ? 'active' : ''}`}
                    onClick={() => {
                      if (sortConfig.key === column && sortConfig.direction === 'asc') {
                        handleSort(column);
                      } else {
                        setSortConfig({ key: column, direction: 'desc' });
                      }
                    }}
                    type="button"
                  >
                    ↓ Z-A
                  </button>
                  {isSorted && (
                    <button
                      className="sort-clear-btn"
                      onClick={() => setSortConfig({ key: null, direction: null })}
                      type="button"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="filter-search">
              <input
                type="text"
                placeholder="Search..."
                value={searchTerms[column] || ''}
                onChange={(e) => handleSearchChange(column, e.target.value)}
                className="filter-search-input"
                autoFocus
              />
            </div>
            <div className="filter-actions">
              <button
                className="filter-action-btn"
                onClick={() => handleSelectAll(column)}
                disabled={allVisibleSelected}
                type="button"
              >
                Select All
              </button>
              <button
                className="filter-action-btn"
                onClick={() => handleClearAll(column)}
                disabled={selectedCount === 0}
                type="button"
              >
                Clear All
              </button>
            </div>
            <div className="filter-options">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option, index) => (
                  <label key={index} className="filter-option">
                    <input
                      type="checkbox"
                      checked={(filters[column] || []).includes(option)}
                      onChange={() => handleFilterChange(column, option)}
                    />
                    <span className="filter-option-text">{option}</span>
                    {(filters[column] || []).includes(option) && <span className="checkmark">✓</span>}
                  </label>
                ))
              ) : (
                <div className="no-results">No results found</div>
              )}
            </div>
            {searchTerms[column] && (
              <div className="filter-footer">
                Showing {filteredOptions.length} of {allOptions.length}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // Render table cell based on column type
  const renderCell = (role, column, isEditing, editData) => {
    const value = column.key === 'roleId' ? role.id : role[column.key];

    if (!isEditing) {
      return <span className="cell-content" title={value}>{value || '-'}</span>;
    }

    // Editing mode
    const editValue = column.key === 'roleId' ? editData.id : editData[column.key];

    if (column.key === 'roleId') {
      return <input type="text" value={editValue} className="editable-input" disabled />;
    } else {
      return (
        <input
          type="text"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(role.id, column.key, e.target.value)}
          className="editable-input"
        />
      );
    }
  };

  // Loading state
  if (isLoadingData) {
    return (
      <div className="roles-page">
        <div className="page-header">
          <h1>Roles and Permissions</h1>
        </div>
        <div style={{ padding: '2rem', textAlign: 'center' }}>
          <p>Loading roles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="roles-page">
      <div className="page-header">
        <h1>Roles and Permissions</h1>
        <div className="button-group">
          {!isCreating && !isEditing ? (
            <>
              <button className="btn create-btn" onClick={handleCreate} type="button">+ Create</button>
              <button className="btn edit-btn" onClick={handleEdit} type="button">✎ Edit</button>
              <button className="btn delete-btn" onClick={handleDelete} type="button" title="Delete">
                <svg className="delete-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
              </button>
            </>
          ) : (
            <>
              <button className="btn save-btn" onClick={handleSave} type="button">✓ Save</button>
              <button className="btn cancel-btn" onClick={isCreating ? handleCancelCreate : handleCancelEdit} type="button">
                × Cancel
              </button>
            </>
          )}
          <button className="btn ai-btn" onClick={handleAIClick} type="button">✨ Try T-Gates A.I</button>
        </div>
      </div>

      <div className="table-header-actions">
        <div className="column-menu-container" ref={columnMenuRef}>
          <button
            className="column-menu-button"
            onClick={toggleColumnMenu}
            type="button"
            title="Column Settings"
            aria-label="Column settings"
          >
            <svg className="menu-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3 9h18V7H3v2zm0 5h18v-2H3v2zm0 5h18v-2H3v2z"/>
            </svg>
          </button>
          {isColumnMenuOpen && (
            <div className="column-menu-dropdown">
              <div className="column-menu-header">
                <span>Column Settings</span>
              </div>
              <div className="column-menu-actions">
                <button className="column-action-btn" onClick={showAllColumns} type="button">
                  Show All
                </button>
                <button className="column-action-btn" onClick={hideAllColumns} type="button">
                  Hide All
                </button>
              </div>
              <div className="column-menu-options">
                {columnDefinitions.map(col => (
                  <label key={col.key} className="column-menu-option">
                    <input
                      type="checkbox"
                      checked={visibleColumns[col.key]}
                      onChange={() => toggleColumnVisibility(col.key)}
                    />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="roles-content-wrapper">
        <div className="table-container">
          <table className="roles-table" ref={tableRef}>
          <thead>
            <tr>
              <th className="select-column">
                <input
                  type="checkbox"
                  checked={selectedRows.length === filteredRoles.length && filteredRoles.length > 0}
                  onChange={handleSelectAllRows}
                  className="select-checkbox"
                />
              </th>
              {columnDefinitions.map(col => visibleColumns[col.key] && (
                <th
                  key={col.key}
                  style={{ width: `${col.width}px` }}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, col.key)}
                  onDragOver={(e) => handleDragOver(e, col.key)}
                  onDragLeave={(e) => handleDragLeave(e, col.key)}
                  onDrop={(e) => handleDrop(e, col.key)}
                  onDragEnd={handleDragEnd}
                  className="reorderable"
                  ref={el => headerCellRefs.current[col.key] = el}
                >
                  <div className="th-content">
                    <span className="th-label">{col.label}</span>
                    <div className="th-actions">
                      <FilterDropdown column={col.key} label={col.label} sortable={col.sortable} />
                      <div
                        className="column-resize-handle"
                        onMouseDown={(e) => handleResizeStart(e, col.key)}
                        onDoubleClick={(e) => handleResizeHandleDoubleClick(e, col.key)}
                        title="Drag to resize, double-click to auto-fit"
                      />
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isCreating && (
              <tr className="new-role-row">
                <td></td>
                {columnDefinitions.map(col => visibleColumns[col.key] && (
                  <td key={col.key}>
                    {col.key === 'roleId' ? (
                      <input type="text" value={newRole.id} className="editable-input" disabled />
                    ) : (
                      <input
                        type="text"
                        value={newRole[col.key] || ''}
                        onChange={(e) => handleNewRoleChange(col.key, e.target.value)}
                        placeholder={`Enter ${col.label.toLowerCase()}`}
                        className="editable-input"
                      />
                    )}
                  </td>
                ))}
              </tr>
            )}
            {filteredRoles.length > 0 ? (
              filteredRoles.map((role) => {
                const isSelected = selectedRows.includes(role.id);
                const editData = editingData[role.id] || role;

                return (
                  <tr
                    key={role.id}
                    className={`${isSelected ? 'selected-row' : ''} ${isEditing ? 'editing-row' : ''} ${selectedRole === role.id ? 'role-selected' : ''}`}
                    onClick={() => handleRoleClick(role.id)}
                    style={{ cursor: isEditing || isCreating ? 'default' : 'pointer' }}
                  >
                    <td className="select-column" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleSelectRow(role.id)}
                        className="select-checkbox"
                      />
                    </td>
                    {columnDefinitions.map(col => visibleColumns[col.key] && (
                      <td key={col.key} className={col.key === 'roleId' ? 'role-id' : ''}>
                        {renderCell(role, col, isEditing, editData)}
                      </td>
                    ))}
                  </tr>
                );
              })
            ) : (
              !isCreating && (
                <tr>
                  <td colSpan={Object.values(visibleColumns).filter(v => v).length + 1} className="no-data">
                    No roles found matching the filters
                  </td>
                </tr>
              )
            )}
          </tbody>
          <tfoot>
            <tr className="footer-row">
              <td className="footer-cell"></td>
              <td className="footer-cell" colSpan={Object.values(visibleColumns).filter(v => v).length}>
                <span className="footer-label">Lines:</span>
                <span className="footer-value">{totalLines}</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Permissions Panel */}
      {selectedRole && !isEditing && !isCreating && (
        <div className="permissions-panel">
          <div className="permissions-header">
            <h3>Permissions for {filteredRoles.find(r => r.id === selectedRole)?.roleName}</h3>
            <div>
              <button
                className="btn save-btn"
                onClick={handleSavePermissions}
                type="button"
                disabled={isSavingPermissions}
                style={{ marginRight: '10px' }}
              >
                {isSavingPermissions ? 'Saving...' : '✓ Save Permissions'}
              </button>
              <button
                className="close-permissions-btn"
                onClick={() => setSelectedRole(null)}
                type="button"
              >
                ×
              </button>
            </div>
          </div>
          <div className="permissions-content">
            {availablePages.map(page => {
              const pagePerms = rolePermissions[selectedRole]?.[page.id] || { enabled: false, read: false, create: false, update: false, delete: false };

              return (
                <div key={page.id} className="permission-item">
                  <div className="permission-page-header">
                    <label className="permission-checkbox-label">
                      <input
                        type="checkbox"
                        checked={pagePerms.enabled}
                        onChange={() => togglePageAccess(selectedRole, page.id)}
                        className="permission-checkbox"
                      />
                      <span className="permission-page-name">
                        {page.name}
                        <span className="permission-category">{page.category}</span>
                      </span>
                    </label>
                  </div>

                  {pagePerms.enabled && (
                    <div className="permission-actions">
                      <label className="permission-action-label">
                        <input
                          type="checkbox"
                          checked={pagePerms.read}
                          onChange={() => togglePermission(selectedRole, page.id, 'read')}
                          className="permission-action-checkbox"
                        />
                        <span>Read</span>
                      </label>
                      <label className="permission-action-label">
                        <input
                          type="checkbox"
                          checked={pagePerms.create}
                          onChange={() => togglePermission(selectedRole, page.id, 'create')}
                          className="permission-action-checkbox"
                        />
                        <span>Create</span>
                      </label>
                      <label className="permission-action-label">
                        <input
                          type="checkbox"
                          checked={pagePerms.update}
                          onChange={() => togglePermission(selectedRole, page.id, 'update')}
                          className="permission-action-checkbox"
                        />
                        <span>Update</span>
                      </label>
                      <label className="permission-action-label">
                        <input
                          type="checkbox"
                          checked={pagePerms.delete}
                          onChange={() => togglePermission(selectedRole, page.id, 'delete')}
                          className="permission-action-checkbox"
                        />
                        <span>Delete</span>
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>

      
      {/* AI Popup */}
{isAIPopupOpen && (
  <>
    <div className="popup-overlay" onClick={handleClosePopup}></div>
    <div className="ai-popup">
      <div className="popup-header">
        <h2>T-Gates A.I Assistant</h2>
        <button className="close-btn" onClick={handleClosePopup} type="button">×</button>
      </div>
      <div className="popup-content">
        <p className="popup-description">Ask me anything about your budget ranges...</p>
        
        {/* AI Response Display */}
        {aiResponse && (
          <div className="ai-response-container">
            <div className="ai-response-header">
              <h3>AI Response</h3>
            </div>
            <div className="ai-response-content">
              {typeof aiResponse === 'string' ? (
                <p>{aiResponse}</p>
              ) : (
                <>
                  {aiResponse.message && <p className="response-message">{aiResponse.message}</p>}
                  {aiResponse.function && (
                    <div className="response-function">
                      <strong>Function:</strong> {aiResponse.function}
                    </div>
                  )}
                  {aiResponse.parameters && (
                    <div className="response-parameters">
                      <strong>Parameters:</strong>
                      <pre>{JSON.stringify(aiResponse.parameters, null, 2)}</pre>
                    </div>
                  )}
                </>
              )}
            </div>
            <button 
              className="approve-btn" 
              onClick={handleApproveAI}
              disabled={isProcessing}
              type="button"
            >
              {isProcessing ? 'Executing...' : '✓ Approve & Execute'}
            </button>
          </div>
        )}
        
        <div className="command-form">
          <div className="input-group">
            <textarea
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyPress={handleCommandKeyPress}
              placeholder="Type your command here..."
              className="command-input"
              rows="3"
              disabled={isProcessing || isRecording}
            />
            <button
              type="button"
              className={`voice-btn ${isRecording ? 'recording' : ''}`}
              onClick={handleVoiceClick}
              title={isRecording ? 'Stop recording' : 'Voice input'}
              disabled={isProcessing}
            >
              <svg className="voice-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {isRecording ? (
                  <rect x="6" y="6" width="12" height="12" />
                ) : (
                  <>
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" y1="19" x2="12" y2="23"></line>
                    <line x1="8" y1="23" x2="16" y2="23"></line>
                  </>
                )}
              </svg>
              {isRecording && <span className="recording-indicator"></span>}
            </button>
          </div>
          <button 
            type="button" 
            className="submit-btn" 
            onClick={handleSubmitCommand}
            disabled={isProcessing || isRecording || !command.trim()}
          >
            {isProcessing ? 'Processing...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  </>
)}
    </div>
  );
}

export default Roles;