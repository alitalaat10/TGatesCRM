// src/pages/prospects.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import prospectService from '../services/prospectService';
import opportunityService from '../services/opportunityService';
import sourceService from '../services/sourceService';
import budgetService from '../services/budgetService';
import './prospects.css';
import aiService from '../services/aiService';

function Prospects() {
  // Default visible columns
  const defaultVisibleColumns = {
    prospectId: true, prospectType: true, name: true, phoneNumber: true,
    email: true, address: false, jobTitle: false, prospectSource: true,
    prospectSubject: true, budgetRange: true, status: true, note: false,
    nextFollowUpDate: false, createdDate: false, createdBy: false,
    modifiedDate: false, modifiedBy: false
  };

  // Initial new prospect data
  const initialNewProspect = {
    id: '',
    prospectType: 'Individual',
    name: '',
    phoneNumber: '',
    email: '',
    address: '',
    jobTitle: '',
    prospectSourceId: '',
    prospectSubject: '',
    budgetRangeId: '',
    status: 'Pending',
    note: '',
    nextFollowUpDate: '',
    createdDate: new Date().toISOString().split('T')[0],
    createdBy: 'Current User',
    modifiedDate: '',
    modifiedBy: '',
    leadId: null
  };

  // Column definitions with default widths
  const initialColumnDefinitions = [
    { key: 'prospectId', label: 'Prospect ID', sortable: true, width: 120 },
    { key: 'prospectType', label: 'Prospect Type', sortable: true, width: 130 },
    { key: 'name', label: 'Name', sortable: true, width: 140 },
    { key: 'phoneNumber', label: 'Phone Number', sortable: true, width: 130 },
    { key: 'email', label: 'Email', sortable: true, width: 180 },
    { key: 'address', label: 'Address', sortable: true, width: 200 },
    { key: 'jobTitle', label: 'Job Title', sortable: true, width: 130 },
    { key: 'prospectSource', label: 'Prospect Source', sortable: true, width: 140 },
    { key: 'prospectSubject', label: 'Prospect Subject', sortable: true, width: 150 },
    { key: 'budgetRange', label: 'Budget Range', sortable: true, width: 140 },
    { key: 'status', label: 'Status', sortable: true, width: 110 },
    { key: 'note', label: 'Note', sortable: false, width: 150 },
    { key: 'nextFollowUpDate', label: 'Next Follow Up', sortable: true, width: 130 },
    { key: 'createdDate', label: 'Created Date', sortable: true, width: 130 },
    { key: 'createdBy', label: 'Created By', sortable: true, width: 120 },
    { key: 'modifiedDate', label: 'Modified Date', sortable: true, width: 130 },
    { key: 'modifiedBy', label: 'Modified By', sortable: true, width: 120 }
  ];
 const AI_SYSTEM_PROMPT = "You are a function calling assistant. Analyze the user input and determine which function to call.\n\nFunctions available:\n1. CreateProspect - for creating prospects\n2. UpdateProspect - for updating prospects\n3. DeleteProspect - for deleting prospects\n4. GetProspect - for retrieving prospect\n5. GetAllProspects - for retrieving all prospects\n\nReturn ONLY a JSON object like:\n{\"function\": \"FunctionName\", \"parameters\": {\"param1\": \"value1\"}}\n\nExamples:\n'create prospect with type Individual and name john and phone 01023063463 and email ali@gmail.com and status Pending , note new prospect , source 1 follow up 19/3/2025 and address haram-giza,egypt ,job title SW developer budget 100-200 subject selling book lead id 2' -> {\"function\": \"CreateProspect\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"Pending\",\"note\":\"new prospect\",\"source\":\"1\",\"followup\":\"19/3/2025\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"budget\":\"100-200\",\"subject\":\"selling book\",\"leadid\":\"2\"}}\n\n'create prospect with type Individual and name john and phone 01023063463 and status Pending , source 1, budget 100-200 subject selling book' -> {\"function\": \"CreateProspect\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\":null,\"status\":\"Pending\",\"note\":null,\"source\":\"1\",\"followup\":null,\"address\":null,\"jobtitle\":null,\"budget\":\"100-200\",\"subject\":\"selling book\",\"leadid\":null}} set the rest parameters with null\n\n'update prospect id 1 with type Individual and name john and phone 01023063463 and email ali@gmail.com and status Pending , note new prospect , source 1 follow up 19/3/2025 and address haram-giza,egypt ,job title SW developer budget 100-200 subject selling book' -> {\"function\": \"UpdateProspect\", \"parameters\": {\"prospectid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"Pending\",\"note\":\"new prospect\",\"source\":\"1\",\"followup\":\"19/3/2025\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"budget\":\"100-200\",\"subject\":\"selling book\"}} or\n\n'update prospect id 1 with type Individual and status Pending , source 1, budget 100-200 subject selling book' -> {\"function\": \"UpdateProspect\", \"parameters\": {\"prospectid\":\"1\",\"name\": null, \"type\":\"Individual\", \"phone\": null ,\"email\":null,\"status\":\"Pending\",\"note\":null,\"source\":\"1\",\"followup\":null,\"address\":null,\"jobtitle\":null,\"budget\":\"100-200\",\"subject\":\"selling book\"}} set the rest parameters with null\n\n'delete prospect with id 2' -> {\"function\": \"DeleteProspect\", \"parameters\": {\"prospectid\": \"2\"}}\n\n'get prospect with id 2' -> {\"function\": \"GetProspect\", \"parameters\": {\"prospectid\": \"2\"}}\n\n'get All prospects' -> {\"function\": \"GetAllProspects\", \"parameters\": {}}";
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
  const [newProspect, setNewProspect] = useState(initialNewProspect);
  const [prospects, setProspects] = useState([]);
  const [sources, setSources] = useState([]);
  const [budgetRanges, setBudgetRanges] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [draggedColumn, setDraggedColumn] = useState(null);
  const [, setIsResizing] = useState(false);
  const [isConversionPopupOpen, setIsConversionPopupOpen] = useState(false);
  const [conversionData, setConversionData] = useState(null);
  const [newOpportunityData, setNewOpportunityData] = useState(null);
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
const [mediaRecorder, setMediaRecorder] = useState(null);
const [audioChunks, setAudioChunks] = useState([]);
const [isProcessing, setIsProcessing] = useState(false);
const [aiResponse, setAiResponse] = useState(null);


  const filterButtonRefs = useRef({});
  const columnMenuRef = useRef(null);
  const tableRef = useRef(null);
  const headerCellRefs = useRef({});
  const importExportRef = useRef(null);
  const fileInputRef = useRef(null);

  // Options
  const statusOptions = ['Pending', 'Disqualified', 'Qualified'];
  const prospectTypeOptions = ['Individual', 'Organization'];

  // Fetch data from API
  useEffect(() => {
    fetchProspects();
    fetchSources();
    fetchBudgetRanges();
  }, []);

  const fetchProspects = async () => {
    setIsLoading(true);
    const result = await prospectService.getAllProspects();

    if (result.success) {
      const transformedData = result.data.map(item => {
        // Convert prospectType - case-insensitive
        let prospectTypeString = 'Individual';
        if (item.prospectType === 2 || item.prospectType === '2') {
          prospectTypeString = 'Organization';
        } else if (typeof item.prospectType === 'string') {
          const typeLower = item.prospectType.toLowerCase();
          if (typeLower === 'organization') {
            prospectTypeString = 'Organization';
          }
        }
        
        // Convert status - case-insensitive
        let statusString = 'Pending';
        const statusLower = typeof item.status === 'string' ? item.status.toLowerCase() : '';
        
        if (item.status === 2 || item.status === '2' || statusLower === 'disqualified') {
          statusString = 'Disqualified';
        } else if (item.status === 3 || item.status === '3' || statusLower === 'qualified') {
          statusString = 'Qualified';
        }
        
        return {
          id: item.id,
          prospectType: prospectTypeString,
          name: item.name,
          phoneNumber: item.phoneNumber,
          email: item.email || '',
          address: item.address || '',
          jobTitle: item.jobTitle || '',
          prospectSource: item.source?.value || '',
          prospectSourceId: item.source?.id || '',
          prospectSubject: item.prospectSubject,
          budgetRange: item.budgetRange?.value || '',
          budgetRangeId: item.budgetRange?.id || '',
          status: statusString,
          note: item.note || '',
          nextFollowUpDate: item.nextFollowUpDate ? item.nextFollowUpDate.split('T')[0] : '',
          createdDate: item.createdDate ? item.createdDate.split('T')[0] : '',
          createdBy: item.createdBy || '',
          modifiedDate: item.modifiedDate ? item.modifiedDate.split('T')[0] : '',
          modifiedBy: item.modifiedBy || '',
          isDeleted: item.isDeleted || false,
          leadId: item.leadId || null
        };
      });
      setProspects(transformedData);
    } else {
      alert(`Error: ${result.error}`);
      setProspects([]);
    }
    setIsLoading(false);
  };

  const fetchSources = async () => {
    const result = await sourceService.getAllSources();
    if (result.success) {
      setSources(result.data);
    } else {
      console.error('Error fetching sources:', result.error);
      setSources([]);
    }
  };

  const fetchBudgetRanges = async () => {
    const result = await budgetService.getAllBudgets();
    if (result.success) {
      setBudgetRanges(result.data);
    } else {
      console.error('Error fetching budget ranges:', result.error);
      setBudgetRanges([]);
    }
  };

  // Initialize filters
  useEffect(() => {
    const initialFilters = {};
    const initialSearchTerms = {};
    columnDefinitions.forEach(col => {
      initialFilters[col.key] = [];
      initialSearchTerms[col.key] = '';
    });
    setFilters(initialFilters);
    setSearchTerms(initialSearchTerms);
  }, [columnDefinitions]);

  const getUniqueValues = useCallback((key) => {
    const actualKey = key === 'prospectId' ? 'id' : key;
    const values = prospects.map(p => p[actualKey]?.toString() || '').filter(v => v !== '');
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [prospects]);

  const getFilteredOptions = useCallback((column) => {
    const allOptions = getUniqueValues(column);
    const searchTerm = searchTerms[column]?.toLowerCase() || '';
    return searchTerm ? allOptions.filter(o => o.toLowerCase().includes(searchTerm)) : allOptions;
  }, [getUniqueValues, searchTerms]);

  const handleSort = (columnKey) => {
    let direction = 'asc';
    if (sortConfig.key === columnKey && sortConfig.direction === 'asc') {
      direction = 'desc';
    } else if (sortConfig.key === columnKey && sortConfig.direction === 'desc') {
      direction = null;
    }
    setSortConfig({ key: columnKey, direction });
  };

  const getSortedAndFilteredProspects = () => {
    let filtered = prospects.filter(p => {
      return Object.keys(filters).every(key => {
        if (filters[key].length === 0) return true;
        const value = key === 'prospectId' ? p.id : p[key];
        return filters[key].includes(value?.toString());
      });
    });

    if (sortConfig.direction && sortConfig.key) {
      filtered.sort((a, b) => {
        const aValue = sortConfig.key === 'prospectId' ? a.id : a[sortConfig.key];
        const bValue = sortConfig.key === 'prospectId' ? b.id : b[sortConfig.key];
        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return filtered;
  };

  const filteredProspects = getSortedAndFilteredProspects();
  const totalLines = filteredProspects.length + (isCreating ? 1 : 0);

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

  const toggleColumnMenu = () => setIsColumnMenuOpen(!isColumnMenuOpen);
  const toggleColumnVisibility = (columnKey) => {
    setVisibleColumns(prev => ({ ...prev, [columnKey]: !prev[columnKey] }));
  };

  const showAllColumns = () => {
    const allVisible = {};
    Object.keys(visibleColumns).forEach(key => { allVisible[key] = true; });
    setVisibleColumns(allVisible);
  };

  const hideAllColumns = () => {
    const allHidden = {};
    Object.keys(visibleColumns).forEach(key => { allHidden[key] = false; });
    setVisibleColumns(allHidden);
  };

  const handleDragStart = (e, columnKey) => {
    setDraggedColumn(columnKey);
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => { e.target.classList?.add('dragging'); }, 0);
  };

  const handleDragOver = (e, columnKey) => {
    e.preventDefault();
    if (!draggedColumn || draggedColumn === columnKey) return;
    e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('drag-over');
  };

  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('drag-over');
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

    e.currentTarget.classList.remove('drag-over');
    document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
    setDraggedColumn(null);
  };

  const handleDragEnd = () => {
    document.querySelectorAll('.dragging, .drag-over').forEach(el => {
      el.classList.remove('dragging', 'drag-over');
    });
    setDraggedColumn(null);
  };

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
        prev.map(col => col.key === columnKey ? { ...col, width: newWidth } : col)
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

  const handleSelectRow = (prospectId) => {
    setSelectedRows(prev =>
      prev.includes(prospectId) ? prev.filter(id => id !== prospectId) : [...prev, prospectId]
    );
  };

  const handleSelectAllRows = () => {
    setSelectedRows(
      selectedRows.length === filteredProspects.length ? [] : filteredProspects.map(p => p.id)
    );
  };

  const handleCreate = () => {
    setIsCreating(true);
    setNewProspect({ ...initialNewProspect });
  };

  const handleSave = async () => {
    const mandatoryFields = ['prospectType', 'name', 'phoneNumber', 'prospectSourceId', 'prospectSubject', 'budgetRangeId', 'status'];
    const missingFields = mandatoryFields.filter(field => {
      const value = isCreating ? newProspect[field] : editingData[selectedRows[0]]?.[field];
      return !value || value.toString().trim() === '';
    });

    if (missingFields.length > 0) {
      alert(`Please fill all mandatory fields: ${missingFields.join(', ')}`);
      return;
    }

    if (isCreating) {
      const result = await prospectService.createProspect(newProspect);
      if (result.success) {
        await fetchProspects();
        setIsCreating(false);
        setNewProspect(initialNewProspect);
        alert('Prospect created successfully!');
      } else {
        alert(`Error: ${result.error}`);
      }
    } else if (isEditing) {
      let allSuccess = true;
      for (const prospectId of selectedRows) {
        if (editingData[prospectId]) {
          const result = await prospectService.updateProspect(prospectId, editingData[prospectId]);
          if (!result.success) {
            allSuccess = false;
            alert(`Error updating prospect ${prospectId}: ${result.error}`);
            break;
          }
        }
      }
      if (allSuccess) {
        await fetchProspects();
        setIsEditing(false);
        setEditingData({});
        setSelectedRows([]);
        alert('Prospect(s) updated successfully!');
      }
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewProspect(initialNewProspect);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingData({});
  };

  const handleNewProspectChange = (field, value) => {
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) return;
    }
    setNewProspect(prev => ({ ...prev, [field]: value }));
  };

  const handleEditingChange = (prospectId, field, value) => {
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) return;
    }
    setEditingData(prev => {
      const current = prev[prospectId] || prospects.find(p => p.id === prospectId);
      return { ...prev, [prospectId]: { ...current, [field]: value } };
    });
  };

  const handleEdit = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one prospect to edit');
      return;
    }

    const lockedProspects = selectedRows.filter(prospectId => {
      const prospect = prospects.find(p => p.id === prospectId);
      return prospect && prospect.status === 'Qualified';
    });

    if (lockedProspects.length > 0) {
      alert('Cannot edit qualified prospects. Qualified prospects are locked and cannot be modified.');
      return;
    }

    setIsEditing(true);
    const initialEditingData = {};
    selectedRows.forEach(prospectId => {
      const prospect = prospects.find(p => p.id === prospectId);
      if (prospect) {
        initialEditingData[prospectId] = { ...prospect };
      }
    });
    setEditingData(initialEditingData);
  };

  const handleQualify = () => {
    if (selectedRows.length === 0) {
      alert('Please select a prospect to qualify');
      return;
    }

    if (selectedRows.length > 1) {
      alert('Please select only one prospect to qualify');
      return;
    }

    const selectedProspect = prospects.find(p => p.id === selectedRows[0]);
    
    if (!selectedProspect) {
      alert('Selected prospect not found');
      return;
    }

    if (selectedProspect.status === 'Qualified') {
      alert('This prospect is already qualified');
      return;
    }

    // Prepare opportunity data with fields to fill
    setNewOpportunityData({
      prospectId: selectedProspect.id,
      opportunityType: selectedProspect.prospectType,
      name: selectedProspect.name,
      phoneNumber: selectedProspect.phoneNumber,
      email: selectedProspect.email || '',
      address: selectedProspect.address || '',
      jobTitle: selectedProspect.jobTitle || '',
      opportunitySourceId: selectedProspect.prospectSourceId,
      opportunitySubject: selectedProspect.prospectSubject || '',  // Let user fill/edit
      budgetRangeId: selectedProspect.budgetRangeId,
      status: 'Postponed',
      note: selectedProspect.note || '',
      nextFollowUpDate: selectedProspect.nextFollowUpDate || ''
    });

    setConversionData(selectedProspect);
    setIsConversionPopupOpen(true);
  };

  const handleConversionSave = async () => {
    // Validate all required fields (opportunitySubject might be empty if user didn't fill it)
    if (!newOpportunityData.opportunitySubject || !newOpportunityData.opportunitySubject.trim()) {
      alert('Please fill in Opportunity Subject');
      return;
    }

    try {
      // Step 1: Create Opportunity
      const opportunityResult = await opportunityService.createOpportunity(newOpportunityData);
      
      if (!opportunityResult.success) {
        alert(`Failed to create opportunity: ${opportunityResult.error}`);
        return;
      }

      // Step 2: Update Prospect Status to Qualified
      const prospectUpdateData = {
        prospectType: conversionData.prospectType,
        name: conversionData.name,
        phoneNumber: conversionData.phoneNumber,
        email: conversionData.email,
        address: conversionData.address,
        jobTitle: conversionData.jobTitle,
        prospectSourceId: conversionData.prospectSourceId,
        prospectSubject: conversionData.prospectSubject,
        budgetRangeId: conversionData.budgetRangeId,
        status: 'Qualified',  // ✅ Update to Qualified
        note: conversionData.note,
        nextFollowUpDate: conversionData.nextFollowUpDate,
        leadId: conversionData.leadId
      };

      const prospectResult = await prospectService.updateProspect(conversionData.id, prospectUpdateData);

      if (!prospectResult.success) {
        alert(`Opportunity created but failed to update prospect status: ${prospectResult.error}`);
      } else {
        alert('Prospect qualified and opportunity created successfully!');
      }

      // Step 3: Refresh and close
      await fetchProspects();
      setIsConversionPopupOpen(false);
      setConversionData(null);
      setNewOpportunityData(null);
      setSelectedRows([]);
      
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  };

  const handleConversionCancel = () => {
    setIsConversionPopupOpen(false);
    setConversionData(null);
    setNewOpportunityData(null);
  };

  const handleConversionDataChange = (field, value) => {
    setNewOpportunityData(prev => ({ ...prev, [field]: value }));
  };

  const handleDelete = async () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one prospect to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedRows.length} prospect(s)?`)) {
      let allSuccess = true;
      for (const prospectId of selectedRows) {
        const result = await prospectService.deleteProspect(prospectId);
        if (!result.success) {
          allSuccess = false;
          alert(`Error deleting prospect ${prospectId}: ${result.error}`);
          break;
        }
      }
      if (allSuccess) {
        await fetchProspects();
        setSelectedRows([]);
        alert('Prospect(s) deleted successfully!');
      }
    }
  };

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
    await fetchProspects();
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


  const getStatusColor = (status) => {
    const colors = { 'Pending': '#f39c12', 'Disqualified': '#e74c3c', 'Qualified': '#27ae60' };
    return colors[status] || '#95a5a6';
  };

  const isMandatoryField = (field) => {
    const mandatoryFields = ['prospectType', 'name', 'phoneNumber', 'prospectSourceId', 'prospectSubject', 'budgetRangeId', 'status'];
    return mandatoryFields.includes(field);
  };

  const isNonEditableField = (field) => {
    const nonEditableFields = ['createdDate', 'createdBy', 'modifiedDate', 'modifiedBy'];
    return nonEditableFields.includes(field);
  };

  const handleExport = () => {
    const exportData = filteredProspects.map(p => ({
      'Prospect ID': p.id, 'Prospect Type': p.prospectType, 'Name': p.name,
      'Phone Number': p.phoneNumber, 'Email': p.email, 'Address': p.address,
      'Job Title': p.jobTitle, 'Prospect Source': p.prospectSource,
      'Prospect Subject': p.prospectSubject, 'Budget Range': p.budgetRange,
      'Status': p.status, 'Note': p.note, 'Next Follow Up Date': p.nextFollowUpDate,
      'Created Date': p.createdDate, 'Created By': p.createdBy,
      'Modified Date': p.modifiedDate, 'Modified By': p.modifiedBy
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Prospects');
    const date = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `prospects_export_${date}.xlsx`);
    setIsImportExportOpen(false);
  };

  const handleImport = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        let successCount = 0;
        let errorCount = 0;

        for (const row of jsonData) {
          const prospectData = {
            prospectType: row['Prospect Type'] || 'Individual',
            name: row['Name'] || '',
            phoneNumber: row['Phone Number'] || '',
            email: row['Email'] || '',
            address: row['Address'] || '',
            jobTitle: row['Job Title'] || '',
            prospectSourceId: sources.find(s => s.value === row['Prospect Source'])?.id || '',
            prospectSubject: row['Prospect Subject'] || '',
            budgetRangeId: budgetRanges.find(b => b.value === row['Budget Range'])?.id || '',
            status: row['Status'] || 'Pending',
            note: row['Note'] || '',
            nextFollowUpDate: row['Next Follow Up Date'] || ''
          };

          if (!prospectData.prospectType || !prospectData.name || !prospectData.phoneNumber || 
              !prospectData.prospectSourceId || !prospectData.prospectSubject || 
              !prospectData.budgetRangeId || !prospectData.status) {
            errorCount++;
            continue;
          }

          const result = await prospectService.createProspect(prospectData);
          if (result.success) successCount++;
          else errorCount++;
        }

        if (successCount > 0) {
          await fetchProspects();
          alert(`Successfully imported ${successCount} prospect(s)!${errorCount > 0 ? ` ${errorCount} failed.` : ''}`);
        } else {
          alert('No valid prospects to import.');
        }
      } catch (error) {
        console.error('Error importing file:', error);
        alert('Error importing file. Please ensure it is a valid Excel file.');
      }
    };

    reader.readAsArrayBuffer(file);
    setIsImportExportOpen(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const toggleImportExport = () => setIsImportExportOpen(!isImportExportOpen);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.filter-dropdown-container')) setOpenFilter(null);
      if (columnMenuRef.current && !columnMenuRef.current.contains(event.target)) setIsColumnMenuOpen(false);
      if (importExportRef.current && !importExportRef.current.contains(event.target)) setIsImportExportOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const FilterDropdown = ({ column, label, sortable }) => {
    const allOptions = getUniqueValues(column);
    const filteredOptions = getFilteredOptions(column);
    const isOpen = openFilter === column;
    const selectedCount = (filters[column] || []).length;
    const visibleSelectedCount = filteredOptions.filter(opt => (filters[column] || []).includes(opt)).length;
    const allVisibleSelected = visibleSelectedCount === filteredOptions.length && filteredOptions.length > 0;
    const isSorted = sortConfig.key === column;

    return (
      <div className="filter-dropdown-container">
        <button ref={el => filterButtonRefs.current[column] = el} className={`filter-button ${selectedCount > 0 || isSorted ? 'filtered' : ''}`} onClick={() => toggleFilter(column)} type="button">
          <svg className="filter-icon" viewBox="0 0 24 24" fill="none">
            <path d="M3 4.6C3 4.03995 3 3.75992 3.10899 3.54601C3.20487 3.35785 3.35785 3.20487 3.54601 3.10899C3.75992 3 4.03995 3 4.6 3H19.4C19.9601 3 20.2401 3 20.454 3.10899C20.6422 3.20487 20.7951 3.35785 20.891 3.54601C21 3.75992 21 4.03995 21 4.6V6.33726C21 6.58185 21 6.70414 20.9724 6.81923C20.9479 6.92127 20.9075 7.01881 20.8526 7.10828C20.7908 7.2092 20.7043 7.29568 20.5314 7.46863L14.4686 13.5314C14.2957 13.7043 14.2092 13.7908 14.1474 13.8917C14.0925 13.9812 14.0521 14.0787 14.0276 14.1808C14 14.2959 14 14.4182 14 14.6627V17L10 21V14.6627C10 14.4182 10 14.2959 9.97237 14.1808C9.94787 14.0787 9.90747 13.9812 9.85264 13.8917C9.7908 13.7908 9.70432 13.7043 9.53137 13.5314L3.46863 7.46863C3.29568 7.29568 3.2092 7.2092 3.14736 7.10828C3.09253 7.01881 3.05213 6.92127 3.02763 6.81923C3 6.70414 3 6.58185 3 6.33726V4.6Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path>
          </svg>
          {selectedCount > 0 && <span className="filter-count">{selectedCount}</span>}
        </button>
        {isOpen && (
          <div className="filter-dropdown" style={{ top: `${dropdownPosition.top}px`, left: `${dropdownPosition.left}px` }}>
            <div className="filter-dropdown-header"><span>{label}</span></div>
            {sortable && (
              <div className="sort-section">
                <div className="sort-label">Sort:</div>
                <div className="sort-buttons">
                  <button className={`sort-option-btn ${sortConfig.key === column && sortConfig.direction === 'asc' ? 'active' : ''}`} onClick={() => handleSort(column)} type="button">↑ A-Z</button>
                  <button className={`sort-option-btn ${sortConfig.key === column && sortConfig.direction === 'desc' ? 'active' : ''}`} onClick={() => { if (sortConfig.key === column && sortConfig.direction === 'asc') { handleSort(column); } else { setSortConfig({ key: column, direction: 'desc' }); } }} type="button">↓ Z-A</button>
                  {isSorted && <button className="sort-clear-btn" onClick={() => setSortConfig({ key: null, direction: null })} type="button">Clear</button>}
                </div>
              </div>
            )}
            <div className="filter-search">
              <input type="text" placeholder="Search..." value={searchTerms[column] || ''} onChange={(e) => handleSearchChange(column, e.target.value)} className="filter-search-input" autoFocus />
            </div>
            <div className="filter-actions">
              <button className="filter-action-btn" onClick={() => handleSelectAll(column)} disabled={allVisibleSelected} type="button">Select All</button>
              <button className="filter-action-btn" onClick={() => handleClearAll(column)} disabled={selectedCount === 0} type="button">Clear All</button>
            </div>
            <div className="filter-options">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option, index) => (
                  <label key={index} className="filter-option">
                    <input type="checkbox" checked={(filters[column] || []).includes(option)} onChange={() => handleFilterChange(column, option)} />
                    <span className="filter-option-text">{option}</span>
                    {(filters[column] || []).includes(option) && <span className="checkmark">✓</span>}
                  </label>
                ))
              ) : (
                <div className="no-results">No results found</div>
              )}
            </div>
            {searchTerms[column] && (
              <div className="filter-footer">Showing {filteredOptions.length} of {allOptions.length}</div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderCell = (prospect, column, isEditingRow, editData) => {
    const value = column.key === 'prospectId' ? prospect.id : prospect[column.key];

    if (!isEditingRow) {
      if (column.key === 'status') {
        return <span className="status-badge" style={{ backgroundColor: getStatusColor(value) }}>{value}</span>;
      }
      return <span className="cell-content" title={value}>{value || '-'}</span>;
    }

    const editValue = column.key === 'prospectId' ? editData.id : editData[column.key];

    if (isNonEditableField(column.key)) {
      return <span className="cell-content non-editable" title={editValue}>{editValue || '-'}</span>;
    }

    if (column.key === 'prospectId') {
      return <input type="text" value={editValue} className="editable-input" disabled />;
    } else if (column.key === 'status') {
      return (
        <select value={editData.status || 'Pending'} onChange={(e) => handleEditingChange(prospect.id, column.key, e.target.value)} className="editable-select" required={isMandatoryField(column.key)}>
          {statusOptions.map(status => <option key={status} value={status}>{status}</option>)}
        </select>
      );
    } else if (column.key === 'prospectType') {
      return (
        <select value={editData.prospectType || 'Individual'} onChange={(e) => handleEditingChange(prospect.id, column.key, e.target.value)} className="editable-select" required={isMandatoryField(column.key)}>
          {prospectTypeOptions.map(type => <option key={type} value={type}>{type}</option>)}
        </select>
      );
    } else if (column.key === 'prospectSource') {
      return (
        <select value={editData.prospectSourceId || ''} onChange={(e) => { const selectedSource = sources.find(s => s.id === parseInt(e.target.value)); handleEditingChange(prospect.id, 'prospectSourceId', e.target.value); if (selectedSource) { handleEditingChange(prospect.id, 'prospectSource', selectedSource.value); } }} className="editable-select" required={isMandatoryField('prospectSourceId')}>
          <option value="">Select Source</option>
          {sources.map(source => <option key={source.id} value={source.id}>{source.value}</option>)}
        </select>
      );
    } else if (column.key === 'budgetRange') {
      return (
        <select value={editData.budgetRangeId || ''} onChange={(e) => { const selectedBudget = budgetRanges.find(b => b.id === parseInt(e.target.value)); handleEditingChange(prospect.id, 'budgetRangeId', e.target.value); if (selectedBudget) { handleEditingChange(prospect.id, 'budgetRange', selectedBudget.value); } }} className="editable-select" required={isMandatoryField('budgetRangeId')}>
          <option value="">Select Budget Range</option>
          {budgetRanges.map(budget => <option key={budget.id} value={budget.id}>{budget.value}</option>)}
        </select>
      );
    } else if (column.key === 'note') {
      return <textarea value={editValue || ''} onChange={(e) => handleEditingChange(prospect.id, column.key, e.target.value)} className="editable-textarea" rows="2" placeholder="Optional note" />;
    } else if (column.key.includes('Date')) {
      return <input type="date" value={editValue || ''} onChange={(e) => handleEditingChange(prospect.id, column.key, e.target.value)} className="editable-input" placeholder="Optional date" />;
    } else if (column.key === 'email') {
      return <input type="email" value={editValue || ''} onChange={(e) => handleEditingChange(prospect.id, column.key, e.target.value)} className="editable-input" placeholder="Optional email" />;
    } else if (column.key === 'phoneNumber') {
      return <input type="tel" value={editValue || ''} onChange={(e) => handleEditingChange(prospect.id, column.key, e.target.value)} className="editable-input" placeholder="Phone number" required={isMandatoryField(column.key)} />;
    } else if (column.key === 'name' || column.key === 'prospectSubject') {
      return <input type="text" value={editValue || ''} onChange={(e) => handleEditingChange(prospect.id, column.key, e.target.value)} className="editable-input" placeholder={isMandatoryField(column.key) ? 'Required' : 'Optional'} required={isMandatoryField(column.key)} />;
    } else {
      return <input type="text" value={editValue || ''} onChange={(e) => handleEditingChange(prospect.id, column.key, e.target.value)} className="editable-input" placeholder={isMandatoryField(column.key) ? 'Required' : 'Optional'} required={isMandatoryField(column.key)} />;
    }
  };

  if (isLoading) {
    return (
      <div className="prospects-page">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px', flexDirection: 'column', gap: '20px' }}>
          <div style={{ border: '4px solid #f3f3f3', borderTop: '4px solid #3498db', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite' }}></div>
          <p>Loading prospects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="prospects-page">
      <div className="page-header">
        <h1>Prospects</h1>
        <div className="button-group">
          {!isCreating && !isEditing ? (
            <>
              <button className="btn create-btn" onClick={handleCreate} type="button">Create</button>
              <button className="btn edit-btn" onClick={handleEdit} type="button">Edit</button>
              <button className="btn qualify-btn" onClick={handleQualify} type="button" title="Qualify Selected" disabled={selectedRows.length !== 1}>Qualify</button>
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
              <button className="btn save-btn" onClick={handleSave} type="button">Save</button>
              <button className="btn cancel-btn" onClick={isCreating ? handleCancelCreate : handleCancelEdit} type="button">Cancel</button>
            </>
          )}
          <button className="btn ai-btn" onClick={handleAIClick} type="button">✨ Try T-Gates A.I</button>
        </div>
      </div>

      <div className="table-header-actions">
        <div className="import-export-container" ref={importExportRef}>
          <button className="import-export-icon-btn" onClick={toggleImportExport} type="button" title="Import/Export Excel">
            <svg className="office-icon" viewBox="0 0 24 24" fill="currentColor">
              <rect width="24" height="24" fill="none"></rect>
              <path d="M3,18l4-1.25V7l7-2V19.5L3.5,18.25,14,22l6-1.25V3.5L14,2,3,5.75Z"></path>
            </svg>
          </button>
          {isImportExportOpen && (
            <div className="import-export-dropdown">
              <button className="dropdown-option" onClick={() => fileInputRef.current?.click()} type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
                Import Excel
              </button>
              <button className="dropdown-option" onClick={handleExport} type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                Export Excel
              </button>
            </div>
          )}
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleImport} style={{ display: 'none' }} />
        </div>
        <div className="column-menu-container" ref={columnMenuRef}>
          <button className="column-menu-button" onClick={toggleColumnMenu} type="button" title="Column Settings">
            <svg className="menu-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3 9h18V7H3v2zm0 5h18v-2H3v2zm0 5h18v-2H3v2z"/>
            </svg>
          </button>
          {isColumnMenuOpen && (
            <div className="column-menu-dropdown">
              <div className="column-menu-header"><span>Column Settings</span></div>
              <div className="column-menu-actions">
                <button className="column-action-btn" onClick={showAllColumns} type="button">Show All</button>
                <button className="column-action-btn" onClick={hideAllColumns} type="button">Hide All</button>
              </div>
              <div className="column-menu-options">
                {columnDefinitions.map(col => (
                  <label key={col.key} className="column-menu-option">
                    <input type="checkbox" checked={visibleColumns[col.key]} onChange={() => toggleColumnVisibility(col.key)} />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="table-container">
        <div className="table-scroll-wrapper">
          <table className="prospects-table" ref={tableRef}>
            <thead>
              <tr>
                <th className="select-column">
                  <input type="checkbox" checked={selectedRows.length === filteredProspects.length && filteredProspects.length > 0} onChange={handleSelectAllRows} className="select-checkbox" />
                </th>
                {columnDefinitions.map(col => visibleColumns[col.key] && (
                  <th key={col.key} style={{ width: `${col.width}px` }} draggable={true} onDragStart={(e) => handleDragStart(e, col.key)} onDragOver={(e) => handleDragOver(e, col.key)} onDragLeave={handleDragLeave} onDrop={(e) => handleDrop(e, col.key)} onDragEnd={handleDragEnd} className="reorderable" ref={el => headerCellRefs.current[col.key] = el}>
                    <div className="th-content">
                      <span className="th-label">{col.label}</span>
                      <div className="th-actions">
                        <FilterDropdown column={col.key} label={col.label} sortable={col.sortable} />
                        <div className="column-resize-handle" onMouseDown={(e) => handleResizeStart(e, col.key)} title="Drag to resize" />
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isCreating && (
                <tr className="new-prospect-row">
                  <td></td>
                  {columnDefinitions.map(col => visibleColumns[col.key] && (
                    <td key={col.key} className={isNonEditableField(col.key) ? 'non-editable-cell' : ''}>
                      {col.key === 'prospectId' ? (
                        <span className="cell-content">Auto-generated</span>
                      ) : col.key === 'status' ? (
                        <select value={newProspect.status} onChange={(e) => handleNewProspectChange('status', e.target.value)} className="editable-select" required>
                          <option value="">Select Status</option>
                          {statusOptions.map(status => <option key={status} value={status}>{status}</option>)}
                        </select>
                      ) : col.key === 'prospectType' ? (
                        <select value={newProspect.prospectType} onChange={(e) => handleNewProspectChange('prospectType', e.target.value)} className="editable-select" required>
                          <option value="">Select Type</option>
                          {prospectTypeOptions.map(type => <option key={type} value={type}>{type}</option>)}
                        </select>
                      ) : col.key === 'prospectSource' ? (
                        <select value={newProspect.prospectSourceId} onChange={(e) => { const selectedSource = sources.find(s => s.id === parseInt(e.target.value)); handleNewProspectChange('prospectSourceId', e.target.value); if (selectedSource) { handleNewProspectChange('prospectSource', selectedSource.value); } }} className="editable-select" required>
                          <option value="">Select Source</option>
                          {sources.map(source => <option key={source.id} value={source.id}>{source.value}</option>)}
                        </select>
                      ) : col.key === 'budgetRange' ? (
                        <select value={newProspect.budgetRangeId} onChange={(e) => { const selectedBudget = budgetRanges.find(b => b.id === parseInt(e.target.value)); handleNewProspectChange('budgetRangeId', e.target.value); if (selectedBudget) { handleNewProspectChange('budgetRange', selectedBudget.value); } }} className="editable-select" required>
                          <option value="">Select Budget Range</option>
                          {budgetRanges.map(budget => <option key={budget.id} value={budget.id}>{budget.value}</option>)}
                        </select>
                      ) : col.key === 'note' ? (
                        <textarea value={newProspect[col.key] || ''} onChange={(e) => handleNewProspectChange(col.key, e.target.value)} placeholder="Optional note" className="editable-textarea" rows="2" />
                      ) : col.key.includes('Date') && !isNonEditableField(col.key) ? (
                        <input type="date" value={newProspect[col.key] || ''} onChange={(e) => handleNewProspectChange(col.key, e.target.value)} className="editable-input" />
                      ) : col.key === 'email' ? (
                        <input type="email" value={newProspect[col.key] || ''} onChange={(e) => handleNewProspectChange(col.key, e.target.value)} placeholder="Optional email" className="editable-input" />
                      ) : col.key === 'phoneNumber' ? (
                        <input type="tel" value={newProspect[col.key] || ''} onChange={(e) => handleNewProspectChange(col.key, e.target.value)} placeholder="Phone number" className="editable-input" required />
                      ) : col.key === 'name' || col.key === 'prospectSubject' ? (
                        <input type="text" value={newProspect[col.key] || ''} onChange={(e) => handleNewProspectChange(col.key, e.target.value)} placeholder={isMandatoryField(col.key) ? 'Required' : 'Optional'} className="editable-input" required={isMandatoryField(col.key)} />
                      ) : isNonEditableField(col.key) ? (
                        <span className="cell-content non-editable">{newProspect[col.key] || '-'}</span>
                      ) : (
                        <input type="text" value={newProspect[col.key] || ''} onChange={(e) => handleNewProspectChange(col.key, e.target.value)} placeholder="Optional" className="editable-input" />
                      )}
                    </td>
                  ))}
                </tr>
              )}
              {filteredProspects.length > 0 ? (
                filteredProspects.map((prospect) => {
                  const isSelected = selectedRows.includes(prospect.id);
                  const editData = editingData[prospect.id] || prospect;
                  const isEditingRow = isEditing && isSelected;

                  return (
                    <tr key={prospect.id} className={`${isSelected ? 'selected-row' : ''} ${isEditingRow ? 'editing-row' : ''}`}>
                      <td className="select-column">
                        <input type="checkbox" checked={isSelected} onChange={() => handleSelectRow(prospect.id)} className="select-checkbox" disabled={isEditing && !isSelected} />
                      </td>
                      {columnDefinitions.map(col => visibleColumns[col.key] && (
                        <td key={col.key} className={`${col.key === 'prospectId' ? 'prospect-id' : ''} ${isNonEditableField(col.key) ? 'non-editable-cell' : ''}`}>
                          {renderCell(prospect, col, isEditingRow, editData)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : (
                !isCreating && (
                  <tr>
                    <td colSpan={Object.values(visibleColumns).filter(v => v).length + 1} className="no-data">No prospects found matching the filters</td>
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

      {isConversionPopupOpen && newOpportunityData && (
        <>
          <div className="popup-overlay" onClick={handleConversionCancel}></div>
          <div className="ai-popup qualify-popup">
            <div className="popup-header">
              <h2>Qualify Prospect to Opportunity</h2>
              <button className="close-btn" onClick={handleConversionCancel} type="button">×</button>
            </div>
            <div className="popup-content">
              <p className="popup-description">
                Converting Prospect: <strong>{conversionData?.name}</strong>
                <br />
                Please review and fill in the required fields:
              </p>
              <div className="qualify-form">
                {/* <div className="form-row">
                  <div className="form-group">
                    <label>Name</label>
                    <input
                      type="text"
                      value={newOpportunityData.name}
                      className="editable-input"
                      disabled
                      style={{ backgroundColor: '#f5f5f5', cursor: 'not-allowed' }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="text"
                      value={newOpportunityData.phoneNumber}
                      className="editable-input"
                      disabled
                      style={{ backgroundColor: '#f5f5f5', cursor: 'not-allowed' }}
                    />
                  </div>
                </div> */}
                <div className="form-row">
                  {/* <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={newOpportunityData.email || ''}
                      onChange={(e) => handleConversionDataChange('email', e.target.value)}
                      placeholder="Enter email (optional)"
                      className="editable-input"
                    />
                  </div> */}
                  <div className="form-group">
                    <label>Address</label>
                    <input
                      type="text"
                      value={newOpportunityData.address || ''}
                      onChange={(e) => handleConversionDataChange('address', e.target.value)}
                      placeholder="Enter address (optional)"
                      className="editable-input"
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Job Title</label>
                    <input
                      type="text"
                      value={newOpportunityData.jobTitle || ''}
                      onChange={(e) => handleConversionDataChange('jobTitle', e.target.value)}
                      placeholder="Enter job title (optional)"
                      className="editable-input"
                    />
                  </div>
                  <div className="form-group">
                    <label>Opportunity Subject <span className="required">*</span></label>
                    <input
                      type="text"
                      value={newOpportunityData.opportunitySubject || ''}
                      onChange={(e) => handleConversionDataChange('opportunitySubject', e.target.value)}
                      placeholder="Enter opportunity subject"
                      className="editable-input"
                      required
                    />
                  </div>
                </div>
                <div className="form-row">
                  {/* <div className="form-group">
                    <label>Note</label>
                    <textarea
                      value={newOpportunityData.note || ''}
                      onChange={(e) => handleConversionDataChange('note', e.target.value)}
                      placeholder="Enter note (optional)"
                      className="editable-textarea"
                      rows="3"
                    />
                  </div> */}
                </div>
                <div className="button-group" style={{ marginTop: '20px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn save-btn" onClick={handleConversionSave}>
                    Qualify & Create Opportunity
                  </button>
                  <button type="button" className="btn cancel-btn" onClick={handleConversionCancel}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Prospects;