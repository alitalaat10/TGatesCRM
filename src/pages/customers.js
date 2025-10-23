// src/pages/customers.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import customerService from '../services/customerService';
import sourceService from '../services/sourceService';
import salesQuotationService from '../services/salesQuotationService';
import aiService from '../services/aiService';
import './customers.css';

function Customers() {
  // Default visible columns
  const defaultVisibleColumns = {
    customerId: true, name: true, type: true, phoneNumber: true,
    email: true, jobTitle: true, birthdate: true, source: true, salesQuotationId: true
  };

  // Initial new customer data
  const initialNewCustomer = {
    id: '', name: '', type: 'Individual', phoneNumber: '',
    email: '', jobTitle: '', birthdate: '', 
    customerSourceId: '', salesQuotationId: ''
  };

  // Column definitions with default widths
  const initialColumnDefinitions = [
    { key: 'customerId', label: 'Customer ID', sortable: true, width: 120 },
    { key: 'name', label: 'Name', sortable: true, width: 160 },
    { key: 'type', label: 'Type', sortable: true, width: 110 },
    { key: 'phoneNumber', label: 'Phone Number', sortable: true, width: 140 },
    { key: 'email', label: 'Email', sortable: true, width: 200 },
    { key: 'jobTitle', label: 'Job Title', sortable: true, width: 130 },
    { key: 'birthdate', label: 'Birthdate', sortable: true, width: 120 },
    { key: 'source', label: 'Source', sortable: true, width: 120 },
    { key: 'salesQuotationId', label: 'Sales Quotation ID', sortable: true, width: 150 }
  ];
const AI_SYSTEM_PROMPT = "You are a function calling assistant. Analyze the user input and determine which function to call.\n\nFunctions available:\n- CreateCustomer - for creating Customer\n- UpdateCustomer - for updating Customer\n- DeleteCustomer - for deleting Customer\n- GetCustomer - for retrieving Customer\n- GetAllCustomers - for retrieving all Customers\n\nReturn ONLY a JSON object like:\n{\"function\": \"FunctionName\", \"parameters\": {\"param1\": \"value1\"}}\n\nExamples:\n'create customer with type Individual and name john and phone 01023063463 and birth date 19-5-2001,email john@domain.com, source 1 ,job title SW developer and  sales Quotation id 2' -> {\"function\": \"CreateCustomer\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"birthdate\":\"19-5-2001\",\"email\":\"john@domain.com\",\"source\":\"1\",\"jobtitle\":\"SW developer\",\"salesquotationid\":\"2\"}}\n\n'create customer with type Individual and name john and phone 01023063463 , source 1 ,  sales Quotation id 2' -> {\"function\": \"CreateCustomer\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"birthdate\":null,\"email\":null,\"source\":\"1\",\"jobtitle\":null,\"salesquotationid\":\"2\"}} set the rest paramters with null\n\n'update customer id 1 with type Individual and name john and phone 01023063463 and birth date 19-5-2001,email john@domain.com, source 1 ,job title SW developer' -> {\"function\": \"UpdateCustomer\", \"parameters\": {\"customerid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"birthdate\":\"19-5-2001\",\"email\":\"john@domain.com\",\"source\":\"1\",\"jobtitle\":\"SW developer\"}}\n\n'update customer id 1 with job title SW developer' -> {\"function\": \"UpdateCustomer\", \"parameters\": {\"customerid\":\"1\",\"name\":null, \"type\":null, \"phone\":null ,\"birthdate\":null,\"email\":null,\"source\":null,\"jobtitle\":\"SW developer\"}} set the rest paramters with null\n\n'delete customer with id 5' -> {\"function\": \"DeleteCustomer\", \"parameters\": {\"customerid\":\"5\"}}\n\n'get customer with id 1' -> {\"function\": \"GetCustomer\", \"parameters\": {\"customerid\":\"1\"}}\n\n'get all customers' -> {\"function\": \"GetAllCustomers\", \"parameters\": {}}";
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
  const [newCustomer, setNewCustomer] = useState(initialNewCustomer);
  const [customers, setCustomers] = useState([]);
  const [sources, setSources] = useState([]);
  const [salesQuotations, setSalesQuotations] = useState([]);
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

  // Options for dropdowns
  const typeOptions = ['Individual', 'Organization'];

  // Fetch data from API
  useEffect(() => {
    fetchCustomers();
    fetchSources();
    fetchSalesQuotations();
  }, []);

  const fetchCustomers = async () => {
    setIsLoading(true);
    const result = await customerService.getAllCustomers();
    
    if (result.success) {
      // Transform API data to match frontend format
      const transformedData = result.data.map(item => {
        let typeString = 'Individual';
        if (item.customerType === 2 || item.customerType === '2') {
          typeString = 'Organization';
        }
        
        return {
          id: item.id,
          name: item.name,
          type: typeString,
          phoneNumber: item.phoneNumber,
          email: item.email || '',
          jobTitle: item.jobTitle || '',
          birthdate: item.birthdate ? item.birthdate.split('T')[0] : '',
          source: item.source?.value || '',
          customerSourceId: item.source?.id || '',
          salesQuotationId: item.salesQuotationId
        };
      });
      setCustomers(transformedData);
    } else {
      alert(`Error: ${result.error}`);
      setCustomers([]);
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

  const fetchSalesQuotations = async () => {
    const result = await salesQuotationService.getAllSalesQuotations();
    
    if (result.success) {
      setSalesQuotations(result.data);
    } else {
      console.error('Error fetching sales quotations:', result.error);
      setSalesQuotations([]);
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
    const actualKey = key === 'customerId' ? 'id' : key;
    const values = customers
      .map(customer => customer[actualKey]?.toString() || '')
      .filter(val => val !== '');
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [customers]);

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

  // Get sorted and filtered customers
  const getSortedAndFilteredCustomers = () => {
    let filtered = customers.filter(customer => {
      return Object.keys(filters).every(key => {
        if (filters[key].length === 0) return true;
        const value = key === 'customerId' ? customer.id : customer[key];
        return filters[key].includes(value?.toString());
      });
    });

    if (sortConfig.direction && sortConfig.key) {
      filtered.sort((a, b) => {
        const aValue = sortConfig.key === 'customerId' ? a.id : a[sortConfig.key];
        const bValue = sortConfig.key === 'customerId' ? b.id : b[sortConfig.key];

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  };

  const filteredCustomers = getSortedAndFilteredCustomers();
  const totalLines = filteredCustomers.length + (isCreating ? 1 : 0);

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
  const handleSelectRow = (customerId) => {
    setSelectedRows(prev =>
      prev.includes(customerId)
        ? prev.filter(id => id !== customerId)
        : [...prev, customerId]
    );
  };

  const handleSelectAllRows = () => {
    setSelectedRows(
      selectedRows.length === filteredCustomers.length
        ? []
        : filteredCustomers.map(customer => customer.id)
    );
  };

  // CRUD operations
  const handleCreate = () => {
    setIsCreating(true);
    setNewCustomer(initialNewCustomer);
  };

  const handleSave = async () => {
    // Validate mandatory fields - updated for backend requirements
    const mandatoryFields = ['name', 'type', 'phoneNumber', 'customerSourceId'];
    const missingFields = mandatoryFields.filter(field => {
      const value = isCreating ? newCustomer[field] : editingData[selectedRows[0]]?.[field];
      return !value || value.toString().trim() === '';
    });

    if (missingFields.length > 0) {
      alert(`Please fill all mandatory fields: ${missingFields.join(', ')}`);
      return;
    }

    if (isCreating) {
      // Create new customer
      const result = await customerService.createCustomer(newCustomer);
      
      if (result.success) {
        await fetchCustomers();
        setIsCreating(false);
        setNewCustomer(initialNewCustomer);
        alert('Customer created successfully!');
      } else {
        alert(`Error: ${result.error}`);
      }
    } else if (isEditing) {
      // Update existing customers
      let allSuccess = true;
      
      for (const customerId of selectedRows) {
        if (editingData[customerId]) {
          const result = await customerService.updateCustomer(customerId, editingData[customerId]);
          
          if (!result.success) {
            allSuccess = false;
            alert(`Error updating customer ${customerId}: ${result.error}`);
            break;
          }
        }
      }
      
      if (allSuccess) {
        await fetchCustomers();
        setIsEditing(false);
        setEditingData({});
        setSelectedRows([]);
        alert('Customer(s) updated successfully!');
      }
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewCustomer(initialNewCustomer);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingData({});
  };

  const handleNewCustomerChange = (field, value) => {
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) {
        return;
      }
    }
    setNewCustomer(prev => ({ ...prev, [field]: value }));
  };

  const handleEditingChange = (customerId, field, value) => {
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) {
        return;
      }
    }
    setEditingData(prev => {
      const current = prev[customerId] || customers.find(customer => customer.id === customerId);
      return { ...prev, [customerId]: { ...current, [field]: value } };
    });
  };

  const handleEdit = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one customer to edit');
      return;
    }

    setIsEditing(true);
    const initialEditingData = {};
    selectedRows.forEach(customerId => {
      const customer = customers.find(p => p.id === customerId);
      if (customer) {
        initialEditingData[customerId] = { ...customer };
      }
    });
    setEditingData(initialEditingData);
  };

  const handleDelete = async () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one customer to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedRows.length} customer(s)?`)) {
      let allSuccess = true;
      
      for (const customerId of selectedRows) {
        const result = await customerService.deleteCustomer(customerId);
        if (!result.success) {
          allSuccess = false;
          alert(`Error deleting customer ${customerId}: ${result.error}`);
          break;
        }
      }
      
      if (allSuccess) {
        await fetchCustomers();
        setSelectedRows([]);
        alert('Customer(s) deleted successfully!');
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
    await fetchCustomers();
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

  // Check if field is mandatory
  const isMandatoryField = (field) => {
  const mandatoryFields = ['name', 'type', 'phoneNumber', 'customerSourceId'];
  return mandatoryFields.includes(field);
};

  // Export to Excel
  const handleExport = () => {
    const exportData = filteredCustomers.map(customer => ({
      'Customer ID': customer.id,
      'Name': customer.name,
      'Type': customer.type,
      'Phone Number': customer.phoneNumber,
      'Email': customer.email,
      'Job Title': customer.jobTitle,
      'Birthdate': customer.birthdate,
      'Source': customer.source,
      'Sales Quotation ID': customer.salesQuotationId
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Customers');

    const date = new Date().toISOString().split('T')[0];
    const filename = `customers_export_${date}.xlsx`;

    XLSX.writeFile(wb, filename);
    setIsImportExportOpen(false);
  };

  // Import from Excel
  const handleImport = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const importedCustomers = jsonData.map((row, index) => {
          return {
            name: row['Name'] || '',
            type: row['Type'] || 'Individual',
            phoneNumber: row['Phone Number'] || '',
            email: row['Email'] || '',
            jobTitle: row['Job Title'] || '',
            birthdate: row['Birthdate'] || '',
            customerSourceId: '', // Will need to map from source string to ID
            salesQuotationId: row['Sales Quotation ID'] || ''
          };
        });

        const invalidCustomers = importedCustomers.filter(customer =>
  !customer.name || !customer.type || !customer.phoneNumber
);

        if (invalidCustomers.length > 0) {
          alert(`${invalidCustomers.length} record(s) have missing mandatory fields and will be skipped.`);
        }

        const validCustomers = importedCustomers.filter(customer =>
  customer.name && customer.type && customer.phoneNumber
);

        if (validCustomers.length > 0) {
          // Note: Import would need additional logic to handle source ID mapping
          alert(`Found ${validCustomers.length} valid customer(s) to import. Manual source mapping required.`);
        } else {
          alert('No valid customers to import.');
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

  // Toggle import/export dropdown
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
  const renderCell = (customer, column, isEditing, editData) => {
    const value = column.key === 'customerId' ? customer.id : customer[column.key];

    if (!isEditing) {
      return <span className="cell-content" title={value}>{value || '-'}</span>;
    }

    const editValue = column.key === 'customerId' ? editData.id : editData[column.key];

    if (column.key === 'customerId') {
      return <input type="text" value={editValue} className="editable-input" disabled />;
    } else if (column.key === 'type') {
      return (
        <select
          value={editValue || ''}
          onChange={(e) => handleEditingChange(customer.id, column.key, e.target.value)}
          className="editable-select"
          required={isMandatoryField(column.key)}
        >
          <option value="">Select Type</option>
          {typeOptions.map(type => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      );
    } else if (column.key === 'source') {
      return (
        <select
          value={editData.customerSourceId || ''}
          onChange={(e) => {
            const selectedSource = sources.find(s => s.id === parseInt(e.target.value));
            handleEditingChange(customer.id, 'customerSourceId', e.target.value);
            if (selectedSource) {
              handleEditingChange(customer.id, 'source', selectedSource.value);
            }
          }}
          className="editable-select"
          required={isMandatoryField('customerSourceId')}
        >
          <option value="">Select Source</option>
          {sources.map(source => (
            <option key={source.id} value={source.id}>{source.value}</option>
          ))}
        </select>
      );
    } else if (column.key === 'salesQuotationId') {
      return (
        <select
          value={editValue || ''}
          onChange={(e) => handleEditingChange(customer.id, column.key, e.target.value)}
          className="editable-select"
          required={isMandatoryField(column.key)}
        >
          <option value="">Select Sales Quotation</option>
          {salesQuotations.map(sq => (
            <option key={sq.id} value={sq.id}>SQ #{sq.id}</option>
          ))}
        </select>
      );
    } else if (column.key === 'birthdate') {
      return (
        <input
          type="date"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(customer.id, column.key, e.target.value)}
          className="editable-input"
        />
      );
    } else if (column.key === 'email') {
      return (
        <input
          type="email"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(customer.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Email"
        />
      );
    } else if (column.key === 'phoneNumber') {
      return (
        <input
          type="tel"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(customer.id, column.key, e.target.value)}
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
          onChange={(e) => handleEditingChange(customer.id, column.key, e.target.value)}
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
          onChange={(e) => handleEditingChange(customer.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Optional"
        />
      );
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="customers-page">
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
          <p>Loading customers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="customers-page">
      <div className="page-header">
        <h1>All Customers</h1>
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
            aria-label="Import/Export options"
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
        <div className="table-scroll-wrapper">
          <table className="customers-table" ref={tableRef}>
            <thead>
              <tr>
                <th className="select-column">
                  <input
                    type="checkbox"
                    checked={selectedRows.length === filteredCustomers.length && filteredCustomers.length > 0}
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
  <tr className="new-customer-row">
    <td></td>
    {columnDefinitions.map(col => visibleColumns[col.key] && (
      <td key={col.key}>
        {col.key === 'customerId' ? (
          <span className="cell-content">Auto-generated</span>
        ) : col.key === 'type' ? (
          <select
            value={newCustomer.type}
            onChange={(e) => handleNewCustomerChange('type', e.target.value)}
            className="editable-select"
            required={isMandatoryField(col.key)}  // <- Changed from 'salesQuotationId' to col.key
          >
            <option value="">Select Type</option>
            {typeOptions.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
                      ) : col.key === 'source' ? (
                        <select
                          value={newCustomer.customerSourceId}
                          onChange={(e) => {
                            const selectedSource = sources.find(s => s.id === parseInt(e.target.value));
                            handleNewCustomerChange('customerSourceId', e.target.value);
                            if (selectedSource) {
                              handleNewCustomerChange('source', selectedSource.value);
                            }
                          }}
                          className="editable-select"
                          required={isMandatoryField('customerSourceId')}
                        >
                          <option value="">Select Source</option>
                          {sources.map(source => (
                            <option key={source.id} value={source.id}>{source.value}</option>
                          ))}
                        </select>
                      ) : col.key === 'salesQuotationId' ? (
                        <select
                          value={newCustomer.salesQuotationId}
                          onChange={(e) => handleNewCustomerChange('salesQuotationId', e.target.value)}
                          className="editable-select"
                          required={isMandatoryField(col.key)}
                        >
                          <option value="">Select Sales Quotation</option>
                          {salesQuotations.map(sq => (
                            <option key={sq.id} value={sq.id}>SQ #{sq.id}</option>
                          ))}
                        </select>
                      ) : col.key === 'birthdate' ? (
                        <input
                          type="date"
                          value={newCustomer[col.key] || ''}
                          onChange={(e) => handleNewCustomerChange(col.key, e.target.value)}
                          className="editable-input"
                        />
                      ) : col.key === 'email' ? (
                        <input
                          type="email"
                          value={newCustomer[col.key] || ''}
                          onChange={(e) => handleNewCustomerChange(col.key, e.target.value)}
                          placeholder="Email"
                          className="editable-input"
                        />
                      ) : col.key === 'phoneNumber' ? (
                        <input
                          type="tel"
                          value={newCustomer[col.key] || ''}
                          onChange={(e) => handleNewCustomerChange(col.key, e.target.value)}
                          placeholder="Phone number"
                          className="editable-input"
                          required={isMandatoryField(col.key)}
                        />
                      ) : col.key === 'name' ? (
                        <input
                          type="text"
                          value={newCustomer[col.key] || ''}
                          onChange={(e) => handleNewCustomerChange(col.key, e.target.value)}
                          placeholder="Name"
                          className="editable-input"
                          required={isMandatoryField(col.key)}
                        />
                      ) : (
                        <input
                          type="text"
                          value={newCustomer[col.key] || ''}
                          onChange={(e) => handleNewCustomerChange(col.key, e.target.value)}
                          placeholder="Optional"
                          className="editable-input"
                        />
                      )}
                    </td>
                  ))}
                </tr>
              )}
              {filteredCustomers.length > 0 ? (
                filteredCustomers.map((customer) => {
                  const isSelected = selectedRows.includes(customer.id);
                  const editData = editingData[customer.id] || customer;
                  const isEditingRow = isEditing && isSelected;

                  return (
                    <tr
                      key={customer.id}
                      className={`${isSelected ? 'selected-row' : ''} ${isEditingRow ? 'editing-row' : ''}`}
                    >
                      <td className="select-column">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(customer.id)}
                          className="select-checkbox"
                          disabled={isEditing && !isSelected}
                        />
                      </td>
                      {columnDefinitions.map(col => visibleColumns[col.key] && (
                        <td key={col.key} className={col.key === 'customerId' ? 'customer-id' : ''}>
                          {renderCell(customer, col, isEditingRow, editData)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : (
                !isCreating && (
                  <tr>
                    <td colSpan={Object.values(visibleColumns).filter(v => v).length + 1} className="no-data">
                      No customers found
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

export default Customers;