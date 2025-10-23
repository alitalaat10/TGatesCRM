// src/pages/leads.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import leadService, { getStatusStringFromEnum, getTypeStringFromEnum } from '../services/leadService';
import sourceService from '../services/sourceService';
import budgetService from '../services/budgetService';
import prospectService from '../services/prospectService';
import './leads.css';
import aiService from '../services/aiService';

function Leads() {
  // Default visible columns
  const defaultVisibleColumns = {
    leadId: true, leadType: true, name: true, phoneNumber: true, 
    email: true, leadSource: true, status: true, note: false,
    nextFollowUpDate: false, leadDateOpened: false, leadOpenedBy: false,
    leadDateClosed: false, leadClosedBy: false, createdDate: false,
    createdBy: false, modifiedDate: false, modifiedBy: false
  };

  // Initial new lead data
  const initialNewLead = {
    id: '', 
    leadType: 'Individual', 
    name: '', 
    phoneNumber: '',
    email: '', 
    leadSourceId: '', 
    status: 'New', 
    note: '',
    nextFollowUpDate: '',
    leadDateOpened: '',
    leadOpenedBy: '',
    leadDateClosed: '', 
    leadClosedBy: '',
    createdDate: new Date().toISOString().split('T')[0], 
    createdBy: '',
    modifiedDate: '', 
    modifiedBy: ''
  };

  // Column definitions with default widths
  const initialColumnDefinitions = [
    { key: 'leadId', label: 'Lead ID', sortable: true, width: 100 },
    { key: 'leadType', label: 'Lead Type', sortable: true, width: 120 },
    { key: 'name', label: 'Name', sortable: true, width: 140 },
    { key: 'phoneNumber', label: 'Phone Number', sortable: true, width: 130 },
    { key: 'email', label: 'Email', sortable: true, width: 180 },
    { key: 'leadSource', label: 'Lead Source', sortable: true, width: 130 },
    { key: 'status', label: 'Status', sortable: true, width: 110 },
    { key: 'note', label: 'Note', sortable: false, width: 150 },
    { key: 'nextFollowUpDate', label: 'Next Follow Up', sortable: true, width: 130 },
    { key: 'leadDateOpened', label: 'Date Opened', sortable: true, width: 130 },
    { key: 'leadOpenedBy', label: 'Opened By', sortable: true, width: 120 },
    { key: 'leadDateClosed', label: 'Date Closed', sortable: true, width: 130 },
    { key: 'leadClosedBy', label: 'Closed By', sortable: true, width: 120 },
    { key: 'createdDate', label: 'Created Date', sortable: true, width: 130 },
    { key: 'createdBy', label: 'Created By', sortable: true, width: 120 },
    { key: 'modifiedDate', label: 'Modified Date', sortable: true, width: 130 },
    { key: 'modifiedBy', label: 'Modified By', sortable: true, width: 120 }
  ];
const AI_SYSTEM_PROMPT = "You are a function calling assistant. Analyze the user input and determine which function to call.\n\nFunctions available:\n1. CreateLead - for creating leads\n2. UpdateLead - for updating leads\n3. DeleteLead - for deleting leads\n4. GetLead - for retrieving lead\n5. GetAllLeads - for retrieving all leads\n\nReturn ONLY a JSON object like:\n{\"function\": \"FunctionName\", \"parameters\": {\"param1\": \"value1\"}}\n\nExamples:\n'create lead with type Individual and name john and phone 01023063463 and email ali@gmail.com and status New , note new lead , source 1 follow up 19/3/2025' -> {\"function\": \"CreateLead\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"New\",\"note\":\"new lead\",\"source\":\"1\",\"followup\":\"19/3/2025\"}}\n\n'create lead with type Individual and name john and phone 01023063463 and status New , source 1' -> {\"function\": \"CreateLead\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": null,\"status\":\"New\",\"note\":null,\"source\":\"1\",\"followup\":null}}\n\n'update lead id 1 with type Individual and name john and phone 01023063463 and email ali@gmail.com and status New , note new lead , source 1 follow up 19/3/2025' -> {\"function\": \"UpdateLead\", \"parameters\": {\"leadid\": \"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"New\",\"note\":\"new lead\",\"source\":\"1\",\"followup\":\"19/3/2025\"}}\n\n'update lead id 1 with type Individual' -> {\"function\": \"UpdateLead\", \"parameters\": {\"leadid\": \"1\",\"name\":null, \"type\":\"Individual\", \"phone\":null ,\"email\": null,\"status\":null,\"note\":null,\"source\":null,\"followup\":null}}\n\n'delete lead with id 2' -> {\"function\": \"DeleteLead\", \"parameters\": {\"leadid\": \"2\"}}\n\n'get lead with id 2' -> {\"function\": \"GetLead\", \"parameters\": {\"leadid\": \"2\"}}\n\n'get all leads' -> {\"function\": \"GetAllLeads\", \"parameters\": {}}";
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
  const [newLead, setNewLead] = useState(initialNewLead);
  const [leads, setLeads] = useState([]);
  const [sources, setSources] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [draggedColumn, setDraggedColumn] = useState(null);
  const [, setIsResizing] = useState(false);
  const [isConversionPopupOpen, setIsConversionPopupOpen] = useState(false);
  const [conversionData, setConversionData] = useState(null);
  const [newProspectData, setNewProspectData] = useState(null);
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
  const [budgets, setBudgets] = useState([]);
  const [isQualifyPopupOpen, setIsQualifyPopupOpen] = useState(false);
  const [qualifyData, setQualifyData] = useState(null);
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
  
  // Updated status options
  const statusOptions = ['New', 'Contacted', 'Qualified', 'Disqualified'];
  const leadTypeOptions = ['Individual', 'Organization'];
  const prospectStatusOptions = ['Pending', 'Qualified', 'Disqualified'];

  // Fetch leads and sources from API
  useEffect(() => {
    fetchLeads();
    fetchSources();
    fetchBudgets();
  }, []);

  const fetchLeads = async () => {
    setIsLoading(true);
    const result = await leadService.getAllLeads();
    
    if (result.success) {
      // Transform API data to match frontend format
      const transformedData = result.data.map(item => {
        // DEBUG: Log the actual values from API
        console.log('Lead from API:', {
          id: item.id,
          leadType: item.leadType,
          leadTypeType: typeof item.leadType,
          status: item.status,
          statusType: typeof item.status
        });
        
        // Convert leadType enum to string
        let leadTypeString = 'Individual';
        if (item.leadType === 2 || item.leadType === '2' || item.leadType === 'Organization') {
          leadTypeString = 'Organization';
        }
        
        // Convert status enum to string - handle both number and string, case-insensitive
        let statusString = 'New';
        const statusLower = typeof item.status === 'string' ? item.status.toLowerCase() : '';
        
        if (item.status === 2 || item.status === '2' || statusLower === 'contacted') {
          statusString = 'Contacted';
        } else if (item.status === 3 || item.status === '3' || statusLower === 'disqualified') {
          statusString = 'Disqualified';
        } else if (item.status === 4 || item.status === '4' || statusLower === 'qualified') {
          statusString = 'Qualified';
        }
        
        console.log('Converted to:', { leadType: leadTypeString, status: statusString });
        
        return {
          id: item.id,
          leadType: leadTypeString,
          name: item.name,
          phoneNumber: item.phoneNumber,
          email: item.email || '',
          leadSource: item.source?.value || '',
          leadSourceId: item.source?.id || '',
          status: statusString,
          note: item.note || '',
          nextFollowUpDate: item.nextFollowUpDate ? item.nextFollowUpDate.split('T')[0] : '',
          leadDateOpened: item.leadDateOpened ? item.leadDateOpened.split('T')[0] : '',
          leadOpenedBy: item.leadOpenedBy || '',
          leadDateClosed: item.leadDateClosed ? item.leadDateClosed.split('T')[0] : '',
          leadClosedBy: item.leadClosedBy || '',
          createdDate: item.createdDate ? item.createdDate.split('T')[0] : '',
          createdBy: item.createdBy || '',
          modifiedDate: item.modifiedDate ? item.modifiedDate.split('T')[0] : '',
          modifiedBy: item.modifiedBy || '',
          isDeleted: item.isDeleted || false
        };
      });
      setLeads(transformedData);
    } else {
      alert(`Error: ${result.error}`);
      setLeads([]);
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

  const fetchBudgets = async () => {
    const result = await budgetService.getAllBudgets();
    
    if (result.success) {
      setBudgets(result.data);
    } else {
      console.error('Error fetching budgets:', result.error);
      setBudgets([]);
    }
  };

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
  }, [columnDefinitions]);

  // Get unique values for filtering
  const getUniqueValues = useCallback((key) => {
    const actualKey = key === 'leadId' ? 'id' : key;
    const values = leads
      .map(lead => lead[actualKey]?.toString() || '')
      .filter(val => val !== '');
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [leads]);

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

  // Get sorted and filtered leads
  const getSortedAndFilteredLeads = () => {
    let filtered = leads.filter(lead => {
      return Object.keys(filters).every(key => {
        if (filters[key].length === 0) return true;
        const value = key === 'leadId' ? lead.id : lead[key];
        return filters[key].includes(value?.toString());
      });
    });

    if (sortConfig.direction && sortConfig.key) {
      filtered.sort((a, b) => {
        const aValue = sortConfig.key === 'leadId' ? a.id : a[sortConfig.key];
        const bValue = sortConfig.key === 'leadId' ? b.id : b[sortConfig.key];

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  };

  const filteredLeads = getSortedAndFilteredLeads();
  const totalLines = filteredLeads.length + (isCreating ? 1 : 0);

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
    
    setTimeout(() => {
      const target = e.target;
      if (target.classList) {
        target.classList.add('dragging');
      }
    }, 0);
  };

  const handleDragOver = (e, columnKey) => {
    e.preventDefault();
    if (!draggedColumn || draggedColumn === columnKey) return;
    e.dataTransfer.dropEffect = 'move';
    
    const targetElement = e.currentTarget;
    targetElement.classList.add('drag-over');
  };

  const handleDragLeave = (e) => {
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
    
    e.currentTarget.classList.remove('drag-over');
    document.querySelectorAll('.dragging').forEach(el => {
      el.classList.remove('dragging');
    });
    
    setDraggedColumn(null);
  };

  const handleDragEnd = () => {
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

  // Row selection
  const handleSelectRow = (leadId) => {
    setSelectedRows(prev =>
      prev.includes(leadId)
        ? prev.filter(id => id !== leadId)
        : [...prev, leadId]
    );
  };

  const handleSelectAllRows = () => {
    setSelectedRows(
      selectedRows.length === filteredLeads.length
        ? []
        : filteredLeads.map(lead => lead.id)
    );
  };

  // CRUD operations
  const handleCreate = () => {
    setIsCreating(true);
    setNewLead({
      ...initialNewLead
    });
  };

  const handleSave = async () => {
    // Validate mandatory fields
    const mandatoryFields = ['leadType', 'name', 'phoneNumber', 'leadSourceId', 'status'];
    const missingFields = mandatoryFields.filter(field => {
      const value = isCreating ? newLead[field] : editingData[selectedRows[0]]?.[field];
      return !value || value.toString().trim() === '';
    });

    if (missingFields.length > 0) {
      alert(`Please fill all mandatory fields: ${missingFields.join(', ')}`);
      return;
    }

    if (isCreating) {
      // Create new lead - leadService handles enum conversion
      const result = await leadService.createLead(newLead);
      
      if (result.success) {
        await fetchLeads();
        setIsCreating(false);
        setNewLead(initialNewLead);
        alert('Lead created successfully!');
      } else {
        alert(`Error: ${result.error}`);
      }
    } else if (isEditing) {
      // Update existing leads - leadService handles enum conversion
      let allSuccess = true;
      
      for (const leadId of selectedRows) {
        if (editingData[leadId]) {
          const result = await leadService.updateLead(leadId, editingData[leadId]);
          
          if (!result.success) {
            allSuccess = false;
            alert(`Error updating lead ${leadId}: ${result.error}`);
            break;
          }
        }
      }
      
      if (allSuccess) {
        await fetchLeads();
        setIsEditing(false);
        setEditingData({});
        setSelectedRows([]);
        alert('Lead(s) updated successfully!');
      }
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewLead(initialNewLead);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingData({});
  };

  const handleNewLeadChange = (field, value) => {
    // Phone number validation
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) {
        return;
      }
    }
    setNewLead(prev => ({ ...prev, [field]: value }));
  };

  const handleEditingChange = (leadId, field, value) => {
    // Phone number validation
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) {
        return;
      }
    }
    setEditingData(prev => {
      const current = prev[leadId] || leads.find(lead => lead.id === leadId);
      return { ...prev, [leadId]: { ...current, [field]: value } };
    });
  };

  const handleEdit = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one lead to edit');
      return;
    }

    // Check if any selected leads are locked (Qualified status)
    const lockedLeads = selectedRows.filter(leadId => {
      const lead = leads.find(l => l.id === leadId);
      return lead && lead.status === 'Qualified';
    });

    if (lockedLeads.length > 0) {
      alert('Cannot edit qualified leads. Qualified leads are locked and cannot be modified.');
      return;
    }

    setIsEditing(true);
    const initialEditingData = {};
    selectedRows.forEach(leadId => {
      const lead = leads.find(l => l.id === leadId);
      if (lead) {
        initialEditingData[leadId] = { ...lead };
      }
    });
    setEditingData(initialEditingData);
  };

  const handleQualify = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one lead to qualify');
      return;
    }

    if (selectedRows.length > 1) {
      alert('Please select only one lead at a time to qualify');
      return;
    }

    const leadId = selectedRows[0];
    const lead = leads.find(l => l.id === leadId);

    if (!lead) return;

    // Prepare prospect data from lead
    const prospectFromLead = {
      prospectType: lead.leadType,
      name: lead.name,
      phoneNumber: lead.phoneNumber,
      email: lead.email || '',
      prospectSource: lead.leadSource,
      status: 'Pending',
      address: '',
      jobTitle: '',
      prospectSubject: '',
      budgetRange: ''
    };

    setConversionData(lead);
    setNewProspectData(prospectFromLead);
    setIsConversionPopupOpen(true);
  };

  const handleConversionSave = async () => {
    // Validate mandatory prospect fields
    const mandatoryFields = ['address', 'jobTitle', 'prospectSubject', 'budgetRange'];
    const missingFields = mandatoryFields.filter(field => {
      return !newProspectData[field] || newProspectData[field].trim() === '';
    });

    if (missingFields.length > 0) {
      alert(`Please fill all mandatory fields: ${missingFields.join(', ')}`);
      return;
    }

    // Update lead status to Qualified - leadService handles conversion
    const leadToUpdate = {
      ...conversionData,
      status: 'Qualified'
    };

    const result = await leadService.updateLead(conversionData.id, leadToUpdate);
    
    if (result.success) {
      await fetchLeads();
      // TODO: Create prospect in prospects state
      console.log('New Prospect Created:', newProspectData);
      alert('Lead qualified successfully! Prospect has been created.');
      
      setIsConversionPopupOpen(false);
      setConversionData(null);
      setNewProspectData(null);
      setSelectedRows([]);
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleConversionCancel = () => {
    setIsConversionPopupOpen(false);
    setConversionData(null);
    setNewProspectData(null);
  };

  const handleConversionDataChange = (field, value) => {
    setNewProspectData(prev => ({ ...prev, [field]: value }));
  };

  // Qualify handlers
  const handleQualifyClick = () => {
  if (selectedRows.length === 0) {
    alert('Please select a lead to qualify');
    return;
  }

  if (selectedRows.length > 1) {
    alert('Please select only one lead to qualify');
    return;
  }

  const selectedLead = leads.find(lead => lead.id === selectedRows[0]);
  
  if (!selectedLead) {
    alert('Selected lead not found');
    return;
  }

  // ✅ التحقق إذا كان الـ Lead مؤهل بالفعل
  if (selectedLead.status === 'Qualified') {
    alert('This lead is already qualified and has a prospect. You cannot qualify it again.');
    return;
  }

  setQualifyData({
    leadId: selectedLead.id || '',
    prospectType: selectedLead.leadType || 'Individual',
    name: selectedLead.name || '',
    phoneNumber: selectedLead.phoneNumber || '',
    email: selectedLead.email || '',
    prospectSourceId: selectedLead.leadSourceId || '',
    address: '',
    jobTitle: '',
    prospectSubject: '',
    budgetRangeId: '',
    status: 'Pending',
    note: selectedLead.note || '',
    nextFollowUpDate: selectedLead.nextFollowUpDate || ''
  });

  setIsQualifyPopupOpen(true);
};

  const handleQualifyDataChange = (field, value) => {
    setQualifyData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleQualifyCancel = () => {
    setIsQualifyPopupOpen(false);
    setQualifyData(null);
  };

 const handleQualifySave = async () => {
  console.log('Qualify Data before validation:', qualifyData);
  
  // التحقق من الحقول المطلوبة
  if (!qualifyData.address || !qualifyData.address.trim() || 
      !qualifyData.jobTitle || !qualifyData.jobTitle.trim() || 
      !qualifyData.prospectSubject || !qualifyData.prospectSubject.trim() || 
      !qualifyData.budgetRangeId) {
    alert('Please fill in all required fields (Address, Job Title, Prospect Subject, Budget Range)');
    return;
  }

  try {
    // إعداد بيانات الـ Prospect
    const prospectData = {
      prospectType: qualifyData.prospectType || 'Individual',
      name: qualifyData.name || '',
      phoneNumber: qualifyData.phoneNumber || '',
      email: qualifyData.email || '',
      prospectSourceId: qualifyData.prospectSourceId || '',
      address: qualifyData.address,
      jobTitle: qualifyData.jobTitle,
      prospectSubject: qualifyData.prospectSubject,
      budgetRangeId: parseInt(qualifyData.budgetRangeId),
      status: qualifyData.status || 'Pending',
      note: qualifyData.note || '',
      nextFollowUpDate: qualifyData.nextFollowUpDate || null,
      leadId: parseInt(qualifyData.leadId) // أرسل الـ leadId عادي
    };

    console.log('Creating prospect with data:', prospectData);

    // إنشاء الـ Prospect
    const prospectResult = await prospectService.createProspect(prospectData);

    if (!prospectResult.success) {
      // ✅ إذا كان الخطأ بسبب وجود prospect مسبقاً
      if (prospectResult.error.includes('Already there is Prospects related with this Lead Id')) {
        alert('This lead already has a prospect. You cannot create another one.');
      } else {
        alert(`Failed to create prospect: ${prospectResult.error}`);
      }
      console.error('Prospect creation failed:', prospectResult);
      return;
    }

    console.log('Prospect created successfully:', prospectResult.data);

    // تحديث حالة الـ Lead إلى Qualified
    const selectedLead = leads.find(lead => lead.id === qualifyData.leadId);
    if (selectedLead) {
      const updateData = {
        leadType: selectedLead.leadType,
        name: selectedLead.name,
        phoneNumber: selectedLead.phoneNumber,
        email: selectedLead.email,
        leadSourceId: selectedLead.leadSourceId,
        status: 'Qualified',
        note: selectedLead.note,
        nextFollowUpDate: selectedLead.nextFollowUpDate
      };

      const leadUpdateResult = await leadService.updateLead(qualifyData.leadId, updateData);

      if (!leadUpdateResult.success) {
        alert(`Prospect created but failed to update lead status: ${leadUpdateResult.error}`);
      } else {
        alert('Lead qualified and prospect created successfully!');
      }
    }

    // تحديث البيانات وإغلاق النافذة
    await fetchLeads();
    handleQualifyCancel();
    setSelectedRows([]);

  } catch (error) {
    console.error('Error during qualification:', error);
    alert(`An error occurred: ${error.message}`);
  }
};

  const handleDelete = async () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one lead to delete');
      return;
    }
    
    if (window.confirm(`Are you sure you want to delete ${selectedRows.length} lead(s)?`)) {
      let allSuccess = true;
      
      for (const leadId of selectedRows) {
        const result = await leadService.deleteLead(leadId);
        if (!result.success) {
          allSuccess = false;
          alert(`Error deleting lead ${leadId}: ${result.error}`);
          break;
        }
      }
      
      if (allSuccess) {
        await fetchLeads();
        setSelectedRows([]);
        alert('Lead(s) deleted successfully!');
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
    await fetchLeads();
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

  // Get status color
  const getStatusColor = (status) => {
    const colors = {
      'New': '#3498db',
      'Contacted': '#f39c12',
      'Disqualified': '#e74c3c',
      'Qualified': '#27ae60'
    };
    return colors[status] || '#95a5a6';
  };

  // Check if field is mandatory
  const isMandatoryField = (field) => {
    const mandatoryFields = ['leadType', 'name', 'phoneNumber', 'leadSourceId', 'status'];
    return mandatoryFields.includes(field);
  };

  // Check if field is non-editable
  const isNonEditableField = (field) => {
    const nonEditableFields = ['createdDate', 'createdBy', 'modifiedDate', 'modifiedBy', 'leadOpenedBy', 'leadClosedBy', 'leadDateOpened', 'leadDateClosed'];
    return nonEditableFields.includes(field);
  };

  // Export to Excel
  const handleExport = () => {
    const exportData = filteredLeads.map(lead => ({
      'Lead ID': lead.id,
      'Lead Type': lead.leadType,
      'Name': lead.name,
      'Phone Number': lead.phoneNumber,
      'Email': lead.email,
      'Lead Source': lead.leadSource,
      'Status': lead.status,
      'Note': lead.note,
      'Next Follow Up Date': lead.nextFollowUpDate,
      'Date Opened': lead.leadDateOpened,
      'Opened By': lead.leadOpenedBy,
      'Date Closed': lead.leadDateClosed,
      'Closed By': lead.leadClosedBy,
      'Created Date': lead.createdDate,
      'Created By': lead.createdBy,
      'Modified Date': lead.modifiedDate,
      'Modified By': lead.modifiedBy
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Leads');

    const date = new Date().toISOString().split('T')[0];
    const filename = `leads_export_${date}.xlsx`;

    XLSX.writeFile(wb, filename);
    setIsImportExportOpen(false);
  };

  // Import from Excel
  const handleImport = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        let successCount = 0;
        let errorCount = 0;

        for (const row of jsonData) {
          const leadData = {
            leadType: row['Lead Type'] || 'Individual',
            name: row['Name'] || '',
            phoneNumber: row['Phone Number'] || '',
            email: row['Email'] || '',
            leadSourceId: sources.find(s => s.value === row['Lead Source'])?.id || '',
            status: row['Status'] || 'New',
            note: row['Note'] || '',
            nextFollowUpDate: row['Next Follow Up Date'] || ''
          };

          // Validate mandatory fields
          if (!leadData.leadType || !leadData.name || !leadData.phoneNumber || !leadData.leadSourceId || !leadData.status) {
            errorCount++;
            continue;
          }

          const result = await leadService.createLead(leadData);
          if (result.success) {
            successCount++;
          } else {
            errorCount++;
          }
        }

        if (successCount > 0) {
          await fetchLeads();
          alert(`Successfully imported ${successCount} lead(s)!${errorCount > 0 ? ` ${errorCount} record(s) failed.` : ''}`);
        } else {
          alert('No valid leads to import.');
        }
      } catch (error) {
        console.error('Error importing file:', error);
        alert('Error importing file. Please make sure the file is a valid Excel file with the correct format.');
      }
    };

    reader.readAsArrayBuffer(file);
    setIsImportExportOpen(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const toggleImportExport = () => {
    setIsImportExportOpen(!isImportExportOpen);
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
      if (importExportRef.current && !importExportRef.current.contains(event.target)) {
        setIsImportExportOpen(false);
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
          <svg className="filter-icon" viewBox="0 0 24 24" fill="none">
            <path d="M3 4.6C3 4.03995 3 3.75992 3.10899 3.54601C3.20487 3.35785 3.35785 3.20487 3.54601 3.10899C3.75992 3 4.03995 3 4.6 3H19.4C19.9601 3 20.2401 3 20.454 3.10899C20.6422 3.20487 20.7951 3.35785 20.891 3.54601C21 3.75992 21 4.03995 21 4.6V6.33726C21 6.58185 21 6.70414 20.9724 6.81923C20.9479 6.92127 20.9075 7.01881 20.8526 7.10828C20.7908 7.2092 20.7043 7.29568 20.5314 7.46863L14.4686 13.5314C14.2957 13.7043 14.2092 13.7908 14.1474 13.8917C14.0925 13.9812 14.0521 14.0787 14.0276 14.1808C14 14.2959 14 14.4182 14 14.6627V17L10 21V14.6627C10 14.4182 10 14.2959 9.97237 14.1808C9.94787 14.0787 9.90747 13.9812 9.85264 13.8917C9.7908 13.7908 9.70432 13.7043 9.53137 13.5314L3.46863 7.46863C3.29568 7.29568 3.2092 7.2092 3.14736 7.10828C3.09253 7.01881 3.05213 6.92127 3.02763 6.81923C3 6.70414 3 6.58185 3 6.33726V4.6Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path>
          </svg>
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
  const renderCell = (lead, column, isEditingRow, editData) => {
    const value = column.key === 'leadId' ? lead.id : lead[column.key];

    if (!isEditingRow) {
      if (column.key === 'status') {
        return (
          <span className="status-badge" style={{ backgroundColor: getStatusColor(value) }}>
            {value}
          </span>
        );
      }
      return <span className="cell-content" title={value}>{value || '-'}</span>;
    }

    // Editing mode
    const editValue = column.key === 'leadId' ? editData.id : editData[column.key];

    // Non-editable fields
    if (isNonEditableField(column.key)) {
      return <span className="cell-content non-editable" title={editValue}>{editValue || '-'}</span>;
    }

    if (column.key === 'leadId') {
      return <input type="text" value={editValue} className="editable-input" disabled />;
    } else if (column.key === 'status') {
      return (
        <select
          value={editData.status || 'New'}
          onChange={(e) => handleEditingChange(lead.id, column.key, e.target.value)}
          className="editable-select"
          required={isMandatoryField(column.key)}
        >
          {statusOptions.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      );
    } else if (column.key === 'leadType') {
      return (
        <select
          value={editData.leadType || 'Individual'}
          onChange={(e) => handleEditingChange(lead.id, column.key, e.target.value)}
          className="editable-select"
          required={isMandatoryField(column.key)}
        >
          {leadTypeOptions.map(type => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      );
    } else if (column.key === 'leadSource') {
      return (
        <select
          value={editData.leadSourceId || ''}
          onChange={(e) => {
            const selectedSource = sources.find(s => s.id === parseInt(e.target.value));
            handleEditingChange(lead.id, 'leadSourceId', e.target.value);
            if (selectedSource) {
              handleEditingChange(lead.id, 'leadSource', selectedSource.value);
            }
          }}
          className="editable-select"
          required={isMandatoryField('leadSourceId')}
        >
          <option value="">Select Source</option>
          {sources.map(source => (
            <option key={source.id} value={source.id}>{source.value}</option>
          ))}
        </select>
      );
    } else if (column.key === 'note') {
      return (
        <textarea
          value={editValue || ''}
          onChange={(e) => handleEditingChange(lead.id, column.key, e.target.value)}
          className="editable-textarea"
          rows="2"
          placeholder="Optional note"
        />
      );
    } else if (column.key.includes('Date')) {
      return (
        <input
          type="date"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(lead.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Optional date"
        />
      );
    } else if (column.key === 'email') {
      return (
        <input
          type="email"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(lead.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Optional email"
        />
      );
    } else if (column.key === 'phoneNumber') {
      return (
        <input
          type="tel"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(lead.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Phone number"
          required={isMandatoryField(column.key)}
        />
      );
    } else if (column.key === 'name') {
      return (
        <input
          type="text"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(lead.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Name"
          required={isMandatoryField(column.key)}
        />
      );
    } else {
      return (
        <input
          type="text"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(lead.id, column.key, e.target.value)}
          className="editable-input"
          placeholder={isMandatoryField(column.key) ? 'Required' : 'Optional'}
          required={isMandatoryField(column.key)}
        />
      );
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="leads-page">
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '400px',
          flexDirection: 'column',
          gap: '20px'
        }}>
          <div style={{
            border: '4px solid #f3f3f3',
            borderTop: '4px solid #3498db',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            animation: 'spin 1s linear infinite'
          }}></div>
          <p>Loading leads...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="leads-page">
      <div className="page-header">
        <h1>Leads</h1>
        <div className="button-group">
          {!isCreating && !isEditing ? (
            <>
              <button className="btn create-btn" onClick={handleCreate} type="button">Create</button>
              <button className="btn edit-btn" onClick={handleEdit} type="button">Edit</button>
              <button className="btn qualify-btn" onClick={handleQualifyClick} type="button" title="Qualify Selected" disabled={selectedRows.length !== 1}>
                Qualify
              </button>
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
              <button className="btn cancel-btn" onClick={isCreating ? handleCancelCreate : handleCancelEdit} type="button">
                Cancel
              </button>
            </>
          )}
          <button className="btn ai-btn" onClick={handleAIClick} type="button">✨ Try T-Gates A.I</button>
        </div>
      </div>

      <div className="table-header-actions">
        <div className="import-export-container" ref={importExportRef}>
          <button
            className="import-export-icon-btn"
            onClick={toggleImportExport}
            type="button"
            title="Import/Export Excel"
          >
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
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleImport}
            style={{ display: 'none' }}
          />
        </div>
        <div className="column-menu-container" ref={columnMenuRef}>
          <button
            className="column-menu-button"
            onClick={toggleColumnMenu}
            type="button"
            title="Column Settings"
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
        <div className="table-scroll-wrapper">
          <table className="leads-table" ref={tableRef}>
            <thead>
              <tr>
                <th className="select-column">
                  <input
                    type="checkbox"
                    checked={selectedRows.length === filteredLeads.length && filteredLeads.length > 0}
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
                    onDragLeave={handleDragLeave}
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
                          title="Drag to resize"
                        />
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isCreating && (
                <tr className="new-lead-row">
                  <td></td>
                  {columnDefinitions.map(col => visibleColumns[col.key] && (
                    <td key={col.key} className={isNonEditableField(col.key) ? 'non-editable-cell' : ''}>
                      {col.key === 'leadId' ? (
                        <span className="cell-content">Auto-generated</span>
                      ) : col.key === 'status' ? (
                        <select
                          value={newLead.status}
                          onChange={(e) => handleNewLeadChange('status', e.target.value)}
                          className="editable-select"
                          required
                        >
                          <option value="">Select Status</option>
                          {statusOptions.map(status => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      ) : col.key === 'leadType' ? (
                        <select
                          value={newLead.leadType}
                          onChange={(e) => handleNewLeadChange('leadType', e.target.value)}
                          className="editable-select"
                          required
                        >
                          <option value="">Select Type</option>
                          {leadTypeOptions.map(type => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                      ) : col.key === 'leadSource' ? (
                        <select
                          value={newLead.leadSourceId}
                          onChange={(e) => {
                            const selectedSource = sources.find(s => s.id === parseInt(e.target.value));
                            handleNewLeadChange('leadSourceId', e.target.value);
                            if (selectedSource) {
                              handleNewLeadChange('leadSource', selectedSource.value);
                            }
                          }}
                          className="editable-select"
                          required
                        >
                          <option value="">Select Source</option>
                          {sources.map(source => (
                            <option key={source.id} value={source.id}>{source.value}</option>
                          ))}
                        </select>
                      ) : col.key === 'note' ? (
                        <textarea
                          value={newLead[col.key] || ''}
                          onChange={(e) => handleNewLeadChange(col.key, e.target.value)}
                          placeholder="Optional note"
                          className="editable-textarea"
                          rows="2"
                        />
                      ) : col.key.includes('Date') && !isNonEditableField(col.key) ? (
                        <input
                          type="date"
                          value={newLead[col.key] || ''}
                          onChange={(e) => handleNewLeadChange(col.key, e.target.value)}
                          className="editable-input"
                        />
                      ) : col.key === 'email' ? (
                        <input
                          type="email"
                          value={newLead[col.key] || ''}
                          onChange={(e) => handleNewLeadChange(col.key, e.target.value)}
                          placeholder="Optional email"
                          className="editable-input"
                        />
                      ) : col.key === 'phoneNumber' ? (
                        <input
                          type="tel"
                          value={newLead[col.key] || ''}
                          onChange={(e) => handleNewLeadChange(col.key, e.target.value)}
                          placeholder="Phone number"
                          className="editable-input"
                          required
                        />
                      ) : col.key === 'name' ? (
                        <input
                          type="text"
                          value={newLead[col.key] || ''}
                          onChange={(e) => handleNewLeadChange(col.key, e.target.value)}
                          placeholder="Name"
                          className="editable-input"
                          required
                        />
                      ) : isNonEditableField(col.key) ? (
                        <span className="cell-content non-editable">{newLead[col.key] || '-'}</span>
                      ) : (
                        <input
                          type="text"
                          value={newLead[col.key] || ''}
                          onChange={(e) => handleNewLeadChange(col.key, e.target.value)}
                          placeholder="Optional"
                          className="editable-input"
                        />
                      )}
                    </td>
                  ))}
                </tr>
              )}
              {filteredLeads.length > 0 ? (
                filteredLeads.map((lead) => {
                  const isSelected = selectedRows.includes(lead.id);
                  const editData = editingData[lead.id] || lead;
                  const isEditingRow = isEditing && isSelected;

                  return (
                    <tr
                      key={lead.id}
                      className={`${isSelected ? 'selected-row' : ''} ${isEditingRow ? 'editing-row' : ''}`}
                    >
                      <td className="select-column">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(lead.id)}
                          className="select-checkbox"
                          disabled={isEditing && !isSelected}
                        />
                      </td>
                      {columnDefinitions.map(col => visibleColumns[col.key] && (
                        <td key={col.key} className={`${col.key === 'leadId' ? 'lead-id' : ''} ${isNonEditableField(col.key) ? 'non-editable-cell' : ''}`}>
                          {renderCell(lead, col, isEditingRow, editData)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : (
                !isCreating && (
                  <tr>
                    <td colSpan={Object.values(visibleColumns).filter(v => v).length + 1} className="no-data">
                      No leads found matching the filters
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

      {/* Conversion Popup - Lead to Prospect */}
      {isConversionPopupOpen && newProspectData && (
        <>
          <div className="popup-overlay" onClick={handleConversionCancel}></div>
          <div className="ai-popup">
            <div className="popup-header">
              <h2>Convert Lead to Prospect</h2>
              <button className="close-btn" onClick={handleConversionCancel} type="button">×</button>
            </div>
            <div className="popup-content">
              <p className="popup-description">Please fill in the additional required fields to create a prospect:</p>
              <div className="conversion-form">
                <div className="form-group">
                  <label>Address (Required) *</label>
                  <input
                    type="text"
                    value={newProspectData.address}
                    onChange={(e) => handleConversionDataChange('address', e.target.value)}
                    placeholder="Enter address"
                    className="editable-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Job Title (Required) *</label>
                  <input
                    type="text"
                    value={newProspectData.jobTitle}
                    onChange={(e) => handleConversionDataChange('jobTitle', e.target.value)}
                    placeholder="Enter job title"
                    className="editable-input"
                    required
                  />
                </div>
                <div className="form-group">
  <label>Prospect Subject <span className="required">*</span></label>
  <input
    type="text"
    value={qualifyData.opportunitySubject || ''} // ✅ CORRECT - matches handleQualifyClick
    onChange={(e) => handleQualifyDataChange('opportunitySubject', e.target.value)}
    placeholder="Enter prospect subject"
    className="editable-input"
    required
  />
</div>
                <div className="form-group">
                  <label>Budget Range (Required) *</label>
                  <select
                    value={newProspectData.budgetRange}
                    onChange={(e) => handleConversionDataChange('budgetRange', e.target.value)}
                    className="editable-select"
                    required
                  >
                    <option value="">Select Budget Range</option>
                    <option value="Under $10,000">Under $10,000</option>
                    <option value="$10,000 - $25,000">$10,000 - $25,000</option>
                    <option value="$25,000 - $50,000">$25,000 - $50,000</option>
                    <option value="$50,000 - $100,000">$50,000 - $100,000</option>
                    <option value="Over $100,000">Over $100,000</option>
                  </select>
                </div>
                <div className="button-group" style={{ marginTop: '20px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn save-btn" onClick={handleConversionSave}>
                    Create Prospect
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

      {/* Qualify Popup - Lead to Prospect */}
      {isQualifyPopupOpen && qualifyData && (
        <>
          <div className="popup-overlay" onClick={handleQualifyCancel}></div>
          <div className="ai-popup qualify-popup">
            <div className="popup-header">
              <h2>Qualify Lead to Prospect</h2>
              <button className="close-btn" onClick={handleQualifyCancel} type="button">×</button>
            </div>
            <div className="popup-content">
              <p className="popup-description">
                Converting Lead: <strong>{qualifyData.name}</strong>
                <br />
                Please fill in the required fields:
              </p>
              <div className="qualify-form">
                <div className="form-row">
                  <div className="form-group">
                    <label>Address <span className="required">*</span></label>
                    <input
                      type="text"
                      value={qualifyData.address}
                      onChange={(e) => handleQualifyDataChange('address', e.target.value)}
                      placeholder="Enter address"
                      className="editable-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Job Title <span className="required">*</span></label>
                    <input
                      type="text"
                      value={qualifyData.jobTitle}
                      onChange={(e) => handleQualifyDataChange('jobTitle', e.target.value)}
                      placeholder="Enter job title"
                      className="editable-input"
                      required
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Prospect Subject <span className="required">*</span></label>
                    <input
                      type="text"
                      value={qualifyData.prospectSubject}
                      onChange={(e) => handleQualifyDataChange('prospectSubject', e.target.value)}
                      placeholder="Enter prospect subject"
                      className="editable-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Budget Range <span className="required">*</span></label>
                    <select
                      value={qualifyData.budgetRangeId}
                      onChange={(e) => handleQualifyDataChange('budgetRangeId', e.target.value)}
                      className="editable-select"
                      required
                    >
                      <option value="">Select Budget Range</option>
                      {budgets.map(budget => (
                        <option key={budget.id} value={budget.id}>{budget.value}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="button-group" style={{ marginTop: '20px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn save-btn" onClick={handleQualifySave}>
                    Qualify & Create Prospect
                  </button>
                  <button type="button" className="btn cancel-btn" onClick={handleQualifyCancel}>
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

export default Leads;