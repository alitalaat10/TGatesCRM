import React, { useState, useEffect, useRef, useCallback } from 'react';
import './users.css';
import { userService } from '../services/userService';
import { roleService } from '../services/roleService';
import aiService from '../services/aiService';

function Users() {
  // Default visible columns
  const defaultVisibleColumns = {
    userId: true,
    username: true,
    email: true,
    role: true
  };

  // Initial new user data
  const initialNewUser = {
    id: '',
    username: '',
    email: '',
    role: 'User',
    createdDate: new Date().toISOString().split('T')[0],
    createdBy: 'Current User',
    modifiedDate: '',
    modifiedBy: ''
  };

  // Column definitions with default widths
  const initialColumnDefinitions = [
    { key: 'userId', label: 'User ID', sortable: true, width: 120 },
    { key: 'username', label: 'Username', sortable: true, width: 180 },
    { key: 'email', label: 'Email', sortable: true, width: 220 },
    { key: 'role', label: 'Role', sortable: true, width: 140 }
  ];
const AI_SYSTEM_PROMPT = "@\"You are a function calling assistant. Analyze the user input and determine which function to call.\n\nFunctions available:\n- AddUser - for adding users\n- UpdateUserRoles - for edit Roles for user\n- GetAllUsers - for retrieving all users\n\nReturn ONLY a JSON object like:\n{\"function\": \"FunctionName\", \"parameters\": {\"param1\": \"value1\"}}\n\nExamples:\n'add user with email ali@gmail.com and password Ali@123 and display name Ali talaat , user name Ali_talaat, phone 01023074727' -> {\"function\": \"AddUser\", \"parameters\": {\"email\":\"ali@gmail.com\",\"password\":\"Ali@123\",\"displayname\":\"Ali talaat\",\"username\":\"Ali_talaat\",\"phonenumber\":\"01023074727\"}}\n\n'update user id 5 roles to SalesManager,Support' -> {\"function\": \"UpdateUserRoles\", \"parameters\": {\"userid\":\"5\",\"roles\":\"SalesManager,Support\"}}\n\n'get all users' -> {\"function\": \"GetAllUsers\", \"parameters\": {}}\"";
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
  const [newUser, setNewUser] = useState(initialNewUser);
  const [users, setUsers] = useState([]);
  const [roleOptions, setRoleOptions] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [draggedColumn, setDraggedColumn] = useState(null);
  const [isResizing, setIsResizing] = useState(false);
const [isRecording, setIsRecording] = useState(false);
const [mediaRecorder, setMediaRecorder] = useState(null);
const [audioChunks, setAudioChunks] = useState([]);
const [isProcessing, setIsProcessing] = useState(false);
const [aiResponse, setAiResponse] = useState(null);


  const filterButtonRefs = useRef({});
  const columnMenuRef = useRef(null);
  const tableRef = useRef(null);
  const headerCellRefs = useRef({});

  // Fetch data on component mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoadingData(true);
      try {
        // Fetch users
        const usersResult = await userService.getAllUsers();
        if (usersResult.success) {
          // Transform backend data to match frontend structure
          const transformedUsers = usersResult.data.map(user => ({
            id: user.id,
            username: user.userName,
            email: user.email,
            role: user.roles && user.roles.length > 0 ? user.roles[0] : 'User',
            createdDate: new Date().toISOString().split('T')[0],
            createdBy: 'System',
            modifiedDate: '',
            modifiedBy: ''
          }));
          setUsers(transformedUsers);
        } else {
          alert('Failed to fetch users: ' + usersResult.error);
        }

        // Fetch roles
        const rolesResult = await roleService.getAllRoles();
        if (rolesResult.success) {
          const roleNames = rolesResult.data.map(role => role.name);
          setRoleOptions(roleNames);
        } else {
          alert('Failed to fetch roles: ' + rolesResult.error);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        alert('An error occurred while fetching data');
      } finally {
        setIsLoadingData(false);
      }
    };

    fetchData();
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
    const actualKey = key === 'userId' ? 'id' : key;
    const values = users
      .map(user => user[actualKey]?.toString() || '')
      .filter(val => val !== '');
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [users]);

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

  // Get sorted and filtered users
  const getSortedAndFilteredUsers = () => {
    let filtered = users.filter(user => {
      return Object.keys(filters).every(key => {
        if (filters[key].length === 0) return true;
        const value = key === 'userId' ? user.id : user[key];
        return filters[key].includes(value);
      });
    });

    if (sortConfig.direction) {
      filtered.sort((a, b) => {
        const aValue = sortConfig.key === 'userId' ? a.id : a[sortConfig.key];
        const bValue = sortConfig.key === 'userId' ? b.id : b[sortConfig.key];

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  };

  const filteredUsers = getSortedAndFilteredUsers();
  const totalLines = filteredUsers.length + (isCreating ? 1 : 0);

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
    filteredUsers.forEach(user => {
      const value = column.key === 'userId' ? user.id : user[column.key];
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

  // Generate new user ID
  const generateNewUserId = () => {
    const maxId = users.reduce((max, user) => {
      const num = parseInt(user.id.split('-')[1]);
      return num > max ? num : max;
    }, 0);
    return `USER-${String(maxId + 1).padStart(3, '0')}`;
  };

  // Row selection
  const handleSelectRow = (userId) => {
    setSelectedRows(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAllRows = () => {
    setSelectedRows(
      selectedRows.length === filteredUsers.length
        ? []
        : filteredUsers.map(user => user.id)
    );
  };

  // CRUD operations
  const handleCreate = () => {
    setIsCreating(true);
    setNewUser({
      ...initialNewUser,
      id: generateNewUserId()
    });
  };

  const handleSave = async () => {
  if (isCreating) {
    if (!newUser.username?.trim() || !newUser.email?.trim()) {
      alert('Please fill all required fields (Username, Email)');
      return;
    }

    // Add password field for new users (you might want to make this a form input)
    const userData = {
      userName: newUser.username,
      email: newUser.email,
      displayName: newUser.username, // or add a separate displayName field
      password: 'TempPassword123!', // Consider adding a password input field
      phoneNumber: newUser.phone || '0000000000' // Add phone field if needed
    };

    const result = await userService.addUser(userData);
    if (result.success) {
      // Transform and add the new user
      const transformedUser = {
        id: result.data.id,
        username: result.data.userName,
        email: result.data.email,
        role: result.data.roles && result.data.roles.length > 0 ? result.data.roles[0] : 'User',
        createdDate: new Date().toISOString().split('T')[0],
        createdBy: 'Current User',
        modifiedDate: '',
        modifiedBy: ''
      };
      setUsers([...users, transformedUser]);
      setIsCreating(false);
      setNewUser(initialNewUser);
      alert('User created successfully');
    } else {
      alert('Failed to create user: ' + result.error);
    }
  } else if (isEditing) {
    // Update user roles with proper error handling
    const updateResults = [];
    const errors = [];

    // Process each user update individually
    for (const userId of Object.keys(editingData)) {
      const editData = editingData[userId];
      const roleToUpdate = [editData.role]; // Backend expects array of role names
      
      console.log(`Updating user ${userId} to role:`, roleToUpdate);

      try {
        const result = await userService.updateUserRoles(userId, roleToUpdate);
        
        if (result.success) {
          updateResults.push({ userId, success: true });
          console.log(`✅ Successfully updated user ${userId}`);
        } else {
          // Try alternative method if first attempt fails
          console.log(`First attempt failed for ${userId}, trying alternative...`);
          const alternativeResult = await userService.updateUserRolesAlternative(userId, roleToUpdate);
          
          if (alternativeResult.success) {
            updateResults.push({ userId, success: true });
            console.log(`✅ Alternative method worked for user ${userId}`);
          } else {
            throw new Error(alternativeResult.error || result.error);
          }
        }
      } catch (error) {
        console.error(`❌ Failed to update user ${userId}:`, error);
        errors.push(`User ${userId}: ${error.message}`);
        updateResults.push({ userId, success: false, error: error.message });
      }
    }

    // Check if we have any failures
    const failedUpdates = updateResults.filter(result => !result.success);
    
    if (failedUpdates.length > 0) {
      const errorMessage = failedUpdates
        .map(result => `User ${result.userId}: ${result.error}`)
        .join('\n');
      
      alert(`Some users could not be updated:\n\n${errorMessage}\n\nPlease check the console for details.`);
      
      // Optional: Only update the successful ones locally
      const successfulUserIds = updateResults
        .filter(result => result.success)
        .map(result => result.userId);
      
      if (successfulUserIds.length > 0) {
        const updatedUsers = users.map(user => {
          if (successfulUserIds.includes(user.id) && editingData[user.id]) {
            return {
              ...user,
              ...editingData[user.id],
              modifiedDate: new Date().toISOString().split('T')[0],
              modifiedBy: 'Current User'
            };
          }
          return user;
        });
        setUsers(updatedUsers);
      }
      
      // Stay in edit mode so user can see what failed
      return;
    }

    // All updates successful - update local state
    const updatedUsers = users.map(user => {
      if (editingData[user.id]) {
        return {
          ...user,
          ...editingData[user.id],
          modifiedDate: new Date().toISOString().split('T')[0],
          modifiedBy: 'Current User'
        };
      }
      return user;
    });
    
    setUsers(updatedUsers);
    setIsEditing(false);
    setEditingData({});
    alert('All users updated successfully!');
  }
};

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewUser(initialNewUser);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingData({});
  };

  const handleNewUserChange = (field, value) => {
    setNewUser(prev => ({ ...prev, [field]: value }));
  };

  const handleEditingChange = (userId, field, value) => {
    setEditingData(prev => {
      const current = prev[userId] || users.find(user => user.id === userId);
      return { ...prev, [userId]: { ...current, [field]: value } };
    });
  };

  const handleEdit = () => {
    if (filteredUsers.length === 0) {
      alert('No users available to edit');
      return;
    }
    setIsEditing(true);
    const initialEditingData = {};
    filteredUsers.forEach(user => {
      initialEditingData[user.id] = { ...user };
    });
    setEditingData(initialEditingData);
  };

  const handleDelete = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one user to delete');
      return;
    }
    if (window.confirm(`Are you sure you want to delete ${selectedRows.length} user(s)?`)) {
      setUsers(users.filter(user => !selectedRows.includes(user.id)));
      setSelectedRows([]);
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
     userService.getAllUsers();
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


  // Get role color
  const getRoleColor = (role) => {
    const colors = {
      'Admin': '#e74c3c',
      'Manager': '#f39c12',
      'User': '#3498db',
      'Viewer': '#95a5a6'
    };
    return colors[role] || '#95a5a6';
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

  // Loading indicator
  if (isLoadingData) {
    return (
      <div className="users-page">
        <div className="loading-container">
          <p>Loading users...</p>
        </div>
      </div>
    );
  }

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
  const renderCell = (user, column, isEditing, editData) => {
    const value = column.key === 'userId' ? user.id : user[column.key];

    if (!isEditing) {
      if (column.key === 'role') {
        return (
          <span className="role-badge" style={{ backgroundColor: getRoleColor(value) }}>
            {value}
          </span>
        );
      }
      return <span className="cell-content" title={value}>{value || '-'}</span>;
    }

    // Editing mode
    const editValue = column.key === 'userId' ? editData.id : editData[column.key];

    if (column.key === 'userId') {
      return <input type="text" value={editValue} className="editable-input" disabled />;
    } else if (column.key === 'role') {
      return (
        <select
          value={editValue || ''}
          onChange={(e) => handleEditingChange(user.id, column.key, e.target.value)}
          className="editable-select"
        >
          {roleOptions.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
      );
    } else if (column.key === 'email') {
      return (
        <input
          type="email"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(user.id, column.key, e.target.value)}
          className="editable-input"
        />
      );
    } else {
      return (
        <input
          type="text"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(user.id, column.key, e.target.value)}
          className="editable-input"
        />
      );
    }
  };

  return (
    <div className="users-page">
      <div className="page-header">
        <h1>Users</h1>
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

      <div className="table-container">
        <table className="users-table" ref={tableRef}>
          <thead>
            <tr>
              <th className="select-column">
                <input
                  type="checkbox"
                  checked={selectedRows.length === filteredUsers.length && filteredUsers.length > 0}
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
              <tr className="new-user-row">
                <td></td>
                {columnDefinitions.map(col => visibleColumns[col.key] && (
                  <td key={col.key}>
                    {col.key === 'userId' ? (
                      <input type="text" value={newUser.id} className="editable-input" disabled />
                    ) : col.key === 'role' ? (
                      <select
                        value={newUser.role}
                        onChange={(e) => handleNewUserChange('role', e.target.value)}
                        className="editable-select"
                      >
                        {roleOptions.map(role => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                    ) : col.key === 'email' ? (
                      <input
                        type="email"
                        value={newUser[col.key] || ''}
                        onChange={(e) => handleNewUserChange(col.key, e.target.value)}
                        placeholder="Enter email"
                        className="editable-input"
                      />
                    ) : (
                      <input
                        type="text"
                        value={newUser[col.key] || ''}
                        onChange={(e) => handleNewUserChange(col.key, e.target.value)}
                        placeholder={`Enter ${col.label.toLowerCase()}`}
                        className="editable-input"
                      />
                    )}
                  </td>
                ))}
              </tr>
            )}
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => {
                const isSelected = selectedRows.includes(user.id);
                const editData = editingData[user.id] || user;

                return (
                  <tr
                    key={user.id}
                    className={`${isSelected ? 'selected-row' : ''} ${isEditing ? 'editing-row' : ''}`}
                  >
                    <td className="select-column">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleSelectRow(user.id)}
                        className="select-checkbox"
                      />
                    </td>
                    {columnDefinitions.map(col => visibleColumns[col.key] && (
                      <td key={col.key} className={col.key === 'userId' ? 'user-id' : ''}>
                        {renderCell(user, col, isEditing, editData)}
                      </td>
                    ))}
                  </tr>
                );
              })
            ) : (
              !isCreating && (
                <tr>
                  <td colSpan={Object.values(visibleColumns).filter(v => v).length + 1} className="no-data">
                    No users found matching the filters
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

export default Users