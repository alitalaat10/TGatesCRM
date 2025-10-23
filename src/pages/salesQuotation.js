// src/pages/salesQuotation.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import salesQuotationService, { getTypeStringFromEnum } from '../services/salesQuotationService';
import sourceService from '../services/sourceService';
import opportunityService from '../services/opportunityService';
import './salesQuotation.css';
import aiService from '../services/aiService';

function SalesQuotations() {
  // Default visible columns
  const defaultVisibleColumns = {
    quotationId: true, opportunityId: true, salesQuotationType: true, name: true,
    phoneNumber: true, email: true, address: true, jobTitle: true,
    salesQuotationSource: true, salesQuotationSubject: true, note: true,
    createdBy: false, createdDate: false, modifiedBy: false, modifiedDate: false
  };

  // Initial new quotation data
  const initialNewQuotation = {
    id: '', opportunityId: '', salesQuotationType: 'Individual', name: '',
    phoneNumber: '', email: '', address: '', jobTitle: '',
    salesQuotationSourceId: '', salesQuotationSubject: '', note: ''
  };
const AI_SYSTEM_PROMPT = "You are a function calling assistant. Analyze the user input and determine which function to call.\n\nFunctions available:\n1. CreateSalesQuotation - for creating SalesQuotation\n2. UpdateSalesQuotation - for updating SalesQuotation\n3. DeleteSalesQuotation - for deleting SalesQuotation\n4. GetSalesQuotation - for retrieving SalesQuotation\n5. GetAllSalesQuotations - for retrieving all SalesQuotations\n\nReturn ONLY a JSON object like:\n{\"function\": \"FunctionName\", \"parameters\": {\"param1\": \"value1\"}}\n\nExamples:\n'create sales quotation with type Individual and name john and email ali@gmail.com and phone 01023063463 , note new sales quotation , source 1 and address haram-giza,egypt ,job title SW developer , subject selling book opportunity id 2' -> {\"function\": \"CreateSalesQuotation\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"note\":\"new sales quotation\",\"source\":\"1\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"subject\":\"selling book\",\"opportunityid\":\"2\"}}\n\n'create sales quotation with type Individual and name john and phone 01023063463 , source 1 ,subject selling book opportunity id 2' -> {\"function\": \"CreateSalesQuotation\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\":null,\"note\":null,\"source\":\"1\",\"address\":null,\"jobtitle\":null,\"subject\":\"selling book\",\"opportunityid\":\"2\"}} set the rest parameters with null\n\n'update sale quotation id 1 with type Individual and name john and phone 01023063463 and email ali@gmail.com , note new opportunity , source 1 and address haram-giza,egypt ,job title SW developer, subject selling book' -> {\"function\": \"UpdateSalesQuotation\", \"parameters\": {\"salesquotationid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"note\":\"new sales quotation\",\"source\":\"1\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"subject\":\"selling book\"}} or\n\n'update sale quotation id 1 with type Individual and name john' -> {\"function\": \"UpdateSalesQuotation\", \"parameters\": {\"salesquotationid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\":null ,\"email\":null,\"note\":null,\"source\":null,\"address\":null,\"jobtitle\":null,\"subject\":null}} set the rest parameters with null\n\n'delete sales quotation with id 3' -> {\"function\": \"DeleteSalesQuotation\", \"parameters\": {\"salesquotationid\":\"3\"}}\n\n'get sales quotation with id 4' -> {\"function\": \"GetSalesQuotation\", \"parameters\": {\"salesquotationid\":\"4\"}}\n\n'get all sales quotations' -> {\"function\": \"GetAllSalesQuotations\", \"parameters\": {}}";
  // Column definitions with default widths
  const initialColumnDefinitions = [
    { key: 'quotationId', label: 'Quotation ID', sortable: true, width: 120 },
    { key: 'opportunityId', label: 'Opportunity ID', sortable: true, width: 130 },
    { key: 'salesQuotationType', label: 'Type', sortable: true, width: 120 },
    { key: 'name', label: 'Name', sortable: true, width: 140 },
    { key: 'phoneNumber', label: 'Phone Number', sortable: true, width: 130 },
    { key: 'email', label: 'Email', sortable: true, width: 180 },
    { key: 'address', label: 'Address', sortable: true, width: 200 },
    { key: 'jobTitle', label: 'Job Title', sortable: true, width: 130 },
    { key: 'salesQuotationSource', label: 'Source', sortable: true, width: 130 },
    { key: 'salesQuotationSubject', label: 'Subject', sortable: true, width: 180 },
    { key: 'note', label: 'Note', sortable: false, width: 150 },
    { key: 'createdBy', label: 'Created By', sortable: true, width: 120 },
    { key: 'createdDate', label: 'Created Date', sortable: true, width: 130 },
    { key: 'modifiedBy', label: 'Modified By', sortable: true, width: 120 },
    { key: 'modifiedDate', label: 'Modified Date', sortable: true, width: 130 }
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
  const [newQuotation, setNewQuotation] = useState(initialNewQuotation);
  const [quotations, setQuotations] = useState([]);
  const [sources, setSources] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [draggedColumn, setDraggedColumn] = useState(null);
  const [, setIsResizing] = useState(false);
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
const [isRecording, setIsRecording] = useState(false);
const [mediaRecorder, setMediaRecorder] = useState(null);
const [audioChunks, setAudioChunks] = useState([]);
const [isProcessing, setIsProcessing] = useState(false);
const [aiResponse, setAiResponse] = useState(null);

  const filterButtonRefs = useRef({});
  const columnMenuRef = useRef(null);
  const tableRef = useRef(null);
  const importExportRef = useRef(null);
  const fileInputRef = useRef(null);
  const headerCellRefs = useRef({});

  // Options
  const typeOptions = ['Individual', 'Organization'];

  // Fetch data from API
  useEffect(() => {
    fetchSalesQuotations();
    fetchSources();
    fetchOpportunities();
  }, []);

  const fetchSalesQuotations = async () => {
    setIsLoading(true);
    const result = await salesQuotationService.getAllSalesQuotations();
    
    if (result.success) {
      // Transform API data to match frontend format
      const transformedData = result.data.map(item => {
        let typeString = 'Individual';
        if (item.salesQuotationType === 2 || item.salesQuotationType === '2' || item.salesQuotationType === 'Organization') {
          typeString = 'Organization';
        }
        
        return {
          id: item.id,
          opportunityId: item.opportunityId,
          salesQuotationType: typeString,
          name: item.name,
          phoneNumber: item.phoneNumber,
          email: item.email || '',
          address: item.address || '',
          jobTitle: item.jobTitle || '',
          salesQuotationSource: item.source?.value || '',
          salesQuotationSourceId: item.source?.id || '',
          salesQuotationSubject: item.salesQuotationSubject,
          note: item.note || '',
          createdBy: item.createdBy || '',
          createdDate: item.createdDate ? item.createdDate.split('T')[0] : '',
          modifiedBy: item.modifiedBy || '',
          modifiedDate: item.modifiedDate ? item.modifiedDate.split('T')[0] : '',
          isDeleted: item.isDeleted || false
        };
      });
      setQuotations(transformedData);
    } else {
      alert(`Error: ${result.error}`);
      setQuotations([]);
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

  const fetchOpportunities = async () => {
    const result = await opportunityService.getAllOpportunities();
    
    if (result.success) {
      setOpportunities(result.data);
    } else {
      console.error('Error fetching opportunities:', result.error);
      setOpportunities([]);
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
    const actualKey = key === 'quotationId' ? 'id' : key;
    const values = quotations
      .map(quotation => quotation[actualKey]?.toString() || '')
      .filter(val => val !== '');
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [quotations]);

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

  // Get sorted and filtered quotations
  const getSortedAndFilteredQuotations = () => {
    let filtered = quotations.filter(quotation => {
      return Object.keys(filters).every(key => {
        if (filters[key].length === 0) return true;
        const value = key === 'quotationId' ? quotation.id : quotation[key];
        return filters[key].includes(value?.toString());
      });
    });

    if (sortConfig.direction && sortConfig.key) {
      filtered.sort((a, b) => {
        const aValue = sortConfig.key === 'quotationId' ? a.id : a[sortConfig.key];
        const bValue = sortConfig.key === 'quotationId' ? b.id : b[sortConfig.key];

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  };

  const filteredQuotations = getSortedAndFilteredQuotations();
  const totalLines = filteredQuotations.length + (isCreating ? 1 : 0);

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
    await fetchSalesQuotations();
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
  const handleSelectRow = (quotationId) => {
    setSelectedRows(prev =>
      prev.includes(quotationId)
        ? prev.filter(id => id !== quotationId)
        : [...prev, quotationId]
    );
  };

  const handleSelectAllRows = () => {
    setSelectedRows(
      selectedRows.length === filteredQuotations.length
        ? []
        : filteredQuotations.map(quotation => quotation.id)
    );
  };

  // CRUD operations
  const handleCreate = () => {
    setIsCreating(true);
    setNewQuotation(initialNewQuotation);
  };

  const handleSave = async () => {
    // Validate mandatory fields
    const mandatoryFields = ['opportunityId', 'salesQuotationType', 'name', 'phoneNumber', 'salesQuotationSourceId', 'salesQuotationSubject'];
    const missingFields = mandatoryFields.filter(field => {
      const value = isCreating ? newQuotation[field] : editingData[selectedRows[0]]?.[field];
      return !value || value.toString().trim() === '';
    });

    if (missingFields.length > 0) {
      alert(`Please fill all mandatory fields: ${missingFields.join(', ')}`);
      return;
    }

    if (isCreating) {
      // Create new sales quotation
      const result = await salesQuotationService.createSalesQuotation(newQuotation);
      
      if (result.success) {
        await fetchSalesQuotations();
        setIsCreating(false);
        setNewQuotation(initialNewQuotation);
        alert('Sales quotation created successfully!');
      } else {
        alert(`Error: ${result.error}`);
      }
    } else if (isEditing) {
      // Update existing sales quotations
      let allSuccess = true;
      
      for (const quotationId of selectedRows) {
        if (editingData[quotationId]) {
          const result = await salesQuotationService.updateSalesQuotation(quotationId, editingData[quotationId]);
          
          if (!result.success) {
            allSuccess = false;
            alert(`Error updating sales quotation ${quotationId}: ${result.error}`);
            break;
          }
        }
      }
      
      if (allSuccess) {
        await fetchSalesQuotations();
        setIsEditing(false);
        setEditingData({});
        setSelectedRows([]);
        alert('Sales quotation(s) updated successfully!');
      }
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewQuotation(initialNewQuotation);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingData({});
  };

  const handleNewQuotationChange = (field, value) => {
    // Phone number validation
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) {
        return;
      }
    }
    setNewQuotation(prev => ({ ...prev, [field]: value }));
  };

  const handleEditingChange = (quotationId, field, value) => {
    // Phone number validation
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) {
        return;
      }
    }
    setEditingData(prev => {
      const current = prev[quotationId] || quotations.find(q => q.id === quotationId);
      return { ...prev, [quotationId]: { ...current, [field]: value } };
    });
  };

  const handleEdit = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one sales quotation to edit');
      return;
    }

    setIsEditing(true);
    const initialEditingData = {};
    selectedRows.forEach(quotationId => {
      const quotation = quotations.find(q => q.id === quotationId);
      if (quotation) {
        initialEditingData[quotationId] = { ...quotation };
      }
    });
    setEditingData(initialEditingData);
  };

  const handleDelete = async () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one sales quotation to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedRows.length} sales quotation(s)?`)) {
      let allSuccess = true;
      
      for (const quotationId of selectedRows) {
        const result = await salesQuotationService.deleteSalesQuotation(quotationId);
        if (!result.success) {
          allSuccess = false;
          alert(`Error deleting sales quotation ${quotationId}: ${result.error}`);
          break;
        }
      }
      
      if (allSuccess) {
        await fetchSalesQuotations();
        setSelectedRows([]);
        alert('Sales quotation(s) deleted successfully!');
      }
    }
  };

  // Check if field is mandatory
  const isMandatoryField = (field) => {
    const mandatoryFields = ['opportunityId', 'salesQuotationType', 'name', 'phoneNumber', 'salesQuotationSourceId', 'salesQuotationSubject'];
    return mandatoryFields.includes(field);
  };

  // Check if field is non-editable
  const isNonEditableField = (field) => {
    const nonEditableFields = ['createdBy', 'createdDate', 'modifiedBy', 'modifiedDate'];
    return nonEditableFields.includes(field);
  };

  // Render table cell
  const renderCell = (quotation, column, isEditingRow, editData) => {
    const value = column.key === 'quotationId' ? quotation.id : quotation[column.key];

    if (!isEditingRow) {
      return <span className="cell-content" title={value}>{value || '-'}</span>;
    }

    // Editing mode
    const editValue = column.key === 'quotationId' ? editData.id : editData[column.key];

    // Non-editable fields
    if (isNonEditableField(column.key)) {
      return <span className="cell-content non-editable" title={editValue}>{editValue || '-'}</span>;
    }

    if (column.key === 'quotationId') {
      return <input type="text" value={editValue} className="editable-input" disabled />;
    } else if (column.key === 'salesQuotationType') {
      return (
        <select
          value={editData.salesQuotationType || 'Individual'}
          onChange={(e) => handleEditingChange(quotation.id, column.key, e.target.value)}
          className="editable-select"
          required={isMandatoryField(column.key)}
        >
          {typeOptions.map(type => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      );
    } else if (column.key === 'opportunityId') {
      return (
        <select
          value={editData.opportunityId || ''}
          onChange={(e) => handleEditingChange(quotation.id, column.key, e.target.value)}
          className="editable-select"
          required={isMandatoryField(column.key)}
        >
          <option value="">Select Opportunity</option>
          {opportunities.map(opp => (
            <option key={opp.id} value={opp.id}>Opp #{opp.id}</option>
          ))}
        </select>
      );
    } else if (column.key === 'salesQuotationSource') {
      return (
        <select
          value={editData.salesQuotationSourceId || ''}
          onChange={(e) => {
            const selectedSource = sources.find(s => s.id === parseInt(e.target.value));
            handleEditingChange(quotation.id, 'salesQuotationSourceId', e.target.value);
            if (selectedSource) {
              handleEditingChange(quotation.id, 'salesQuotationSource', selectedSource.value);
            }
          }}
          className="editable-select"
          required={isMandatoryField('salesQuotationSourceId')}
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
          onChange={(e) => handleEditingChange(quotation.id, column.key, e.target.value)}
          className="editable-textarea"
          rows="2"
          placeholder="Optional note"
        />
      );
    } else if (column.key === 'email') {
      return (
        <input
          type="email"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(quotation.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Optional email"
        />
      );
    } else if (column.key === 'phoneNumber') {
      return (
        <input
          type="tel"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(quotation.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Phone number"
          required={isMandatoryField(column.key)}
        />
      );
    } else {
      return (
        <input
          type="text"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(quotation.id, column.key, e.target.value)}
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
      <div className="prospects-page">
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
          <p>Loading sales quotations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="prospects-page">
      <div className="page-header">
        <h1>Sales Quotations</h1>
        <div className="button-group">
          {!isCreating && !isEditing ? (
            <>
              <button className="btn create-btn" onClick={handleCreate} type="button">Create</button>
              <button className="btn edit-btn" onClick={handleEdit} type="button">Edit</button>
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
        </div>
      </div>

      <div className="table-container">
        <div className="table-scroll-wrapper">
          <table className="prospects-table" ref={tableRef}>
            <thead>
              <tr>
                <th className="select-column">
                  <input
                    type="checkbox"
                    checked={selectedRows.length === filteredQuotations.length && filteredQuotations.length > 0}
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
                <tr className="new-prospect-row">
                  <td></td>
                  {columnDefinitions.map(col => visibleColumns[col.key] && (
                    <td key={col.key} className={isNonEditableField(col.key) ? 'non-editable-cell' : ''}>
                      {col.key === 'quotationId' ? (
                        <span className="cell-content">Auto-generated</span>
                      ) : col.key === 'salesQuotationType' ? (
                        <select
                          value={newQuotation.salesQuotationType}
                          onChange={(e) => handleNewQuotationChange('salesQuotationType', e.target.value)}
                          className="editable-select"
                          required
                        >
                          <option value="">Select Type</option>
                          {typeOptions.map(type => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                      ) : col.key === 'opportunityId' ? (
                        <select
                          value={newQuotation.opportunityId}
                          onChange={(e) => handleNewQuotationChange('opportunityId', e.target.value)}
                          className="editable-select"
                          required
                        >
                          <option value="">Select Opportunity</option>
                          {opportunities.map(opp => (
                            <option key={opp.id} value={opp.id}>Opportunity #{opp.id}</option>
                          ))}
                        </select>
                      ) : col.key === 'salesQuotationSource' ? (
                        <select
                          value={newQuotation.salesQuotationSourceId}
                          onChange={(e) => {
                            const selectedSource = sources.find(s => s.id === parseInt(e.target.value));
                            handleNewQuotationChange('salesQuotationSourceId', e.target.value);
                            if (selectedSource) {
                              handleNewQuotationChange('salesQuotationSource', selectedSource.value);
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
                          value={newQuotation[col.key] || ''}
                          onChange={(e) => handleNewQuotationChange(col.key, e.target.value)}
                          placeholder="Optional note"
                          className="editable-textarea"
                          rows="2"
                        />
                      ) : col.key === 'email' ? (
                        <input
                          type="email"
                          value={newQuotation[col.key] || ''}
                          onChange={(e) => handleNewQuotationChange(col.key, e.target.value)}
                          placeholder="Optional email"
                          className="editable-input"
                        />
                      ) : col.key === 'phoneNumber' ? (
                        <input
                          type="tel"
                          value={newQuotation[col.key] || ''}
                          onChange={(e) => handleNewQuotationChange(col.key, e.target.value)}
                          placeholder="Phone number"
                          className="editable-input"
                          required
                        />
                      ) : col.key === 'name' ? (
                        <input
                          type="text"
                          value={newQuotation[col.key] || ''}
                          onChange={(e) => handleNewQuotationChange(col.key, e.target.value)}
                          placeholder="Name"
                          className="editable-input"
                          required
                        />
                      ) : col.key === 'salesQuotationSubject' ? (
                        <input
                          type="text"
                          value={newQuotation[col.key] || ''}
                          onChange={(e) => handleNewQuotationChange(col.key, e.target.value)}
                          placeholder="Subject"
                          className="editable-input"
                          required
                        />
                      ) : isNonEditableField(col.key) ? (
                        <span className="cell-content non-editable">{newQuotation[col.key] || '-'}</span>
                      ) : (
                        <input
                          type="text"
                          value={newQuotation[col.key] || ''}
                          onChange={(e) => handleNewQuotationChange(col.key, e.target.value)}
                          placeholder="Optional"
                          className="editable-input"
                        />
                      )}
                    </td>
                  ))}
                </tr>
              )}
              {filteredQuotations.length > 0 ? (
                filteredQuotations.map((quotation) => {
                  const isSelected = selectedRows.includes(quotation.id);
                  const editData = editingData[quotation.id] || quotation;
                  const isEditingRow = isEditing && isSelected;

                  return (
                    <tr
                      key={quotation.id}
                      className={`${isSelected ? 'selected-row' : ''} ${isEditingRow ? 'editing-row' : ''}`}
                    >
                      <td className="select-column">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(quotation.id)}
                          className="select-checkbox"
                          disabled={isEditing && !isSelected}
                        />
                      </td>
                      {columnDefinitions.map(col => visibleColumns[col.key] && (
                        <td key={col.key} className={`${col.key === 'quotationId' ? 'prospect-id' : ''} ${isNonEditableField(col.key) ? 'non-editable-cell' : ''}`}>
                          {renderCell(quotation, col, isEditingRow, editData)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : (
                !isCreating && (
                  <tr>
                    <td colSpan={Object.values(visibleColumns).filter(v => v).length + 1} className="no-data">
                      No sales quotations found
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
    </div>
  );
}

export default SalesQuotations;