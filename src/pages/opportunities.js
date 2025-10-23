import React, { useState, useEffect, useRef, useCallback } from 'react';
import opportunityService from '../services/opportunityService';
import sourceService from '../services/sourceService';
import budgetService from '../services/budgetService';
import salesQuotationService from '../services/salesQuotationService';
import './opportunities.css';
import aiService from '../services/aiService';

function Opportunities() {
  // Default visible columns (from Opportunity ID to Status)
  const defaultVisibleColumns = {
    opportunityId: true, opportunityType: true, name: true, phoneNumber: true,
    email: true, address: true, jobTitle: true, opportunitySource: true,
    opportunitySubject: true, budgetRange: true, status: true, note: false,
    nextFollowUpDate: false, createdDate: false, createdBy: false,
    modifiedDate: false, modifiedBy: false
  };

  // Initial new opportunity data
  const initialNewOpportunity = {
    opportunityType: 'Individual',
    name: '',
    phoneNumber: '',
    email: '',
    address: '',
    jobTitle: '',
    opportunitySourceId: '',
    opportunitySource: '',
    opportunitySubject: '',
    budgetRangeId: '',
    budgetRange: '',
    status: 'Postponed',
    note: '',
    nextFollowUpDate: '',
    prospectId: null
  };

  // Sample opportunities data
  const sampleOpportunities = [
    {
      id: 'OP0001', opportunityType: 'Individual', name: 'Jennifer Martinez',
      phoneNumber: '+1 555-0301', email: 'jennifer.martinez@email.com',
      address: '234 Commerce St, Austin, TX 78701', jobTitle: 'VP of Sales',
      opportunitySource: 'Website', opportunitySubject: 'CRM Software Implementation',
      budgetRange: '$50,000 - $100,000', status: 'New', note: 'High priority client',
      nextFollowUpDate: '2025-10-23', createdDate: '2025-10-13',
      createdBy: 'John Davis', modifiedDate: '2025-10-15', modifiedBy: 'Emily Johnson'
    },
    {
      id: 'OP0002', opportunityType: 'Corporate', name: 'Innovation Labs Inc',
      phoneNumber: '+1 555-0302', email: 'contact@innovationlabs.com',
      address: '567 Innovation Dr, Boston, MA 02101', jobTitle: 'Chief Strategy Officer',
      opportunitySource: 'Referral', opportunitySubject: 'Digital Transformation',
      budgetRange: 'Over $100,000', status: 'Contacted', note: 'Needs proposal by end of month',
      nextFollowUpDate: '2025-10-20', createdDate: '2025-10-09',
      createdBy: 'Sarah Johnson', modifiedDate: '2025-10-16', modifiedBy: 'Mike Wilson'
    },
    {
      id: 'OP0003', opportunityType: 'Individual', name: 'Michael Thompson',
      phoneNumber: '+1 555-0303', email: 'michael.thompson@email.com',
      address: '890 Enterprise Way, Seattle, WA 98101', jobTitle: 'Director of IT',
      opportunitySource: 'Event', opportunitySubject: 'Cloud Migration Services',
      budgetRange: '$25,000 - $50,000', status: 'Qualified', note: 'Ready to sign contract',
      nextFollowUpDate: '2025-10-18', createdDate: '2025-10-01',
      createdBy: 'Lisa Anderson', modifiedDate: '2025-10-14', modifiedBy: 'David Brown'
    }
  ];

  // Column definitions with default widths
  const initialColumnDefinitions = [
    { key: 'opportunityId', label: 'Opportunity ID', sortable: true, width: 130 },
    { key: 'opportunityType', label: 'Opportunity Type', sortable: true, width: 140 },
    { key: 'name', label: 'Name', sortable: true, width: 140 },
    { key: 'phoneNumber', label: 'Phone Number', sortable: true, width: 130 },
    { key: 'email', label: 'Email', sortable: true, width: 180 },
    { key: 'address', label: 'Address', sortable: true, width: 200 },
    { key: 'jobTitle', label: 'Job Title', sortable: true, width: 140 },
    { key: 'opportunitySource', label: 'Opportunity Source', sortable: true, width: 150 },
    { key: 'opportunitySubject', label: 'Opportunity Subject', sortable: true, width: 180 },
    { key: 'budgetRange', label: 'Budget Range', sortable: true, width: 140 },
    { key: 'status', label: 'Status', sortable: true, width: 100 },
    { key: 'note', label: 'Note', sortable: false, width: 150 },
    { key: 'nextFollowUpDate', label: 'Next Follow Up Date', sortable: true, width: 150 },
    { key: 'createdDate', label: 'Created Date', sortable: true, width: 120 },
    { key: 'createdBy', label: 'Created By', sortable: true, width: 120 },
    { key: 'modifiedDate', label: 'Modified Date', sortable: true, width: 130 },
    { key: 'modifiedBy', label: 'Modified By', sortable: true, width: 120 }
  ];
const AI_SYSTEM_PROMPT = "You are a function calling assistant. Analyze the user input and determine which function to call.\n\nFunctions available:\n1. CreateOpportunity - for creating Opportunity\n2. UpdateOpportunity - for updating Opportunity\n3. DeleteOpportunity - for deleting Opportunity\n4. GetOpportunity - for retrieving Opportunity\n5. GetAllOpportunities - for retrieving all Opportunities\n\nReturn ONLY a JSON object like:\n{\"function\": \"FunctionName\", \"parameters\": {\"param1\": \"value1\"}}\n\nExamples:\n'create opportunity with type Individual and name john and phone 01023063463 and email ali@gmail.com and status Postponed , note new opportunity , source 1 follow up 19/3/2025 and address haram-giza,egypt ,job title SW developer budget 100-200 subject selling book prospect id 2' -> {\"function\": \"CreateOpportunity\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"Postponed\",\"note\":\"new opportunity\",\"source\":\"1\",\"followup\":\"19/3/2025\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"budget\":\"100-200\",\"subject\":\"selling book\",\"prospectid\":\"2\"}}\n\n'create opportunity with type Individual and name john and phone 01023063463 and status Postponed , source 1, budget 100-200 subject selling book' -> {\"function\": \"CreateOpportunity\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\":null,\"status\":\"Postponed\",\"note\":null,\"source\":\"1\",\"followup\":null,\"address\":null,\"jobtitle\":null,\"budget\":\"100-200\",\"subject\":\"selling book\",\"prospectid\":null}} set the rest parameters with null\n\n'update opportunity id 1 with type Individual and name john and phone 01023063463 and email ali@gmail.com and status Postponed , note new opportunity , source 1 follow up 19/3/2025 and address haram-giza,egypt ,job title SW developer budget 100-200 subject selling book' -> {\"function\": \"UpdateOpportunity\", \"parameters\": {\"opportunityid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"Postponed\",\"note\":\"new opportunity\",\"source\":\"1\",\"followup\":\"19/3/2025\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"budget\":\"100-200\",\"subject\":\"selling book\"}} or\n\n'update opportunity id 1 with type Individual and status Postponed , source 1, budget 100-200 subject selling book' -> {\"function\": \"UpdateOpportunity\", \"parameters\": {\"opportunityid\":\"1\",\"name\": null, \"type\":\"Individual\", \"phone\": null ,\"email\":null,\"status\":\"Postponed\",\"note\":null,\"source\":\"1\",\"followup\":null,\"address\":null,\"jobtitle\":null,\"budget\":\"100-200\",\"subject\":\"selling book\"}} set the rest parameters with null\n\n'delete opportunity with id 2' -> {\"function\": \"DeleteOpportunity\", \"parameters\": {\"opportunityid\": \"2\"}}\n\n'get opportunity with id 2' -> {\"function\": \"GetOpportunity\", \"parameters\": {\"opportunityid\": \"2\"}}\n\n'get All opportunities' -> {\"function\": \"GetAllOpportunities\", \"parameters\": {}}";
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
  const [newOpportunity, setNewOpportunity] = useState(initialNewOpportunity);
  const [opportunities, setOpportunities] = useState([]);
  const [sources, setSources] = useState([]);
  const [budgetRanges, setBudgetRanges] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [draggedColumn, setDraggedColumn] = useState(null);
  const [, setIsResizing] = useState(false);
  const [isWonPopupOpen, setIsWonPopupOpen] = useState(false);
const [wonData, setWonData] = useState(null);
const [isRecording, setIsRecording] = useState(false);
const [mediaRecorder, setMediaRecorder] = useState(null);
const [audioChunks, setAudioChunks] = useState([]);
const [isProcessing, setIsProcessing] = useState(false);
const [aiResponse, setAiResponse] = useState(null);


  const filterButtonRefs = useRef({});
  const columnMenuRef = useRef(null);
  const tableRef = useRef(null);
  const headerCellRefs = useRef({});

  // Updated status options
  const statusOptions = ['Postponed', 'Won', 'Lost'];
  const opportunityTypeOptions = ['Individual', 'Organization'];

  // Fetch data from API
  useEffect(() => {
    fetchOpportunities();
    fetchSources();
    fetchBudgetRanges();
  }, []);

  const fetchOpportunities = async () => {
    setIsLoading(true);
    const result = await opportunityService.getAllOpportunities();

    if (result.success) {
      const transformedData = result.data.map(item => {
        // Convert opportunityType - handle both number and string
        let opportunityTypeString = 'Individual';
        if (item.opportunityType === 2 || item.opportunityType === '2') {
          opportunityTypeString = 'Organization';
        } else if (typeof item.opportunityType === 'string') {
          const typeLower = item.opportunityType.toLowerCase();
          if (typeLower === 'organization' || typeLower === 'corporate') {
            opportunityTypeString = 'Organization';
          }
        }
        
        // Convert status - handle both number and string, case-insensitive
        let statusString = 'Postponed';
        const statusLower = typeof item.status === 'string' ? item.status.toLowerCase() : '';
        
        if (item.status === 2 || item.status === '2' || statusLower === 'won') {
          statusString = 'Won';
        } else if (item.status === 3 || item.status === '3' || statusLower === 'lost') {
          statusString = 'Lost';
        }
        
        return {
          id: item.id,
          opportunityType: opportunityTypeString,
          name: item.name,
          phoneNumber: item.phoneNumber,
          email: item.email || '',
          address: item.address || '',
          jobTitle: item.jobTitle || '',
          opportunitySource: item.source?.value || '',
          opportunitySourceId: item.source?.id || '',
          opportunitySubject: item.opportunitySubject,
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
          prospectId: item.prospectId || null
        };
      });
      setOpportunities(transformedData);
    } else {
      alert(`Error: ${result.error}`);
      setOpportunities([]);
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
    const actualKey = key === 'opportunityId' ? 'id' : key;
    const values = opportunities
      .map(opportunity => opportunity[actualKey]?.toString() || '')
      .filter(val => val !== '');
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [opportunities]);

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

  // Get sorted and filtered opportunities
  const getSortedAndFilteredOpportunities = () => {
    let filtered = opportunities.filter(opportunity => {
      return Object.keys(filters).every(key => {
        if (filters[key].length === 0) return true;
        const value = key === 'opportunityId' ? opportunity.id : opportunity[key];
        return filters[key].includes(value);
      });
    });

    if (sortConfig.direction) {
      filtered.sort((a, b) => {
        const aValue = sortConfig.key === 'opportunityId' ? a.id : a[sortConfig.key];
        const bValue = sortConfig.key === 'opportunityId' ? b.id : b[sortConfig.key];

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  };

  const filteredOpportunities = getSortedAndFilteredOpportunities();
  const totalLines = filteredOpportunities.length + (isCreating ? 1 : 0);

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

  // Generate new opportunity ID with OP prefix and 4 digits
  // Row selection
  const handleSelectRow = (opportunityId) => {
    setSelectedRows(prev =>
      prev.includes(opportunityId)
        ? prev.filter(id => id !== opportunityId)
        : [...prev, opportunityId]
    );
  };

  const handleSelectAllRows = () => {
    setSelectedRows(
      selectedRows.length === filteredOpportunities.length
        ? []
        : filteredOpportunities.map(opportunity => opportunity.id)
    );
  };

  // CRUD operations
  const handleCreate = () => {
    setIsCreating(true);
    setNewOpportunity(initialNewOpportunity);
  };

  const handleSave = async () => {
    // Validate mandatory fields (email is optional)
    const mandatoryFields = ['opportunityType', 'name', 'phoneNumber', 'opportunitySourceId', 'opportunitySubject', 'budgetRangeId', 'status'];
    const missingFields = mandatoryFields.filter(field => {
      const value = isCreating ? newOpportunity[field] : editingData[selectedRows[0]]?.[field];
      return !value || value.toString().trim() === '';
    });

    if (missingFields.length > 0) {
      alert(`Please fill all mandatory fields: ${missingFields.join(', ')}`);
      return;
    }

    if (isCreating) {
      // Create new opportunity
      const result = await opportunityService.createOpportunity(newOpportunity);
      
      if (result.success) {
        await fetchOpportunities();
        setIsCreating(false);
        setNewOpportunity(initialNewOpportunity);
        alert('Opportunity created successfully!');
      } else {
        alert(`Error: ${result.error}`);
      }
    } else if (isEditing) {
      // Update existing opportunities
      let allSuccess = true;
      
      for (const opportunityId of selectedRows) {
        if (editingData[opportunityId]) {
          const result = await opportunityService.updateOpportunity(opportunityId, editingData[opportunityId]);
          
          if (!result.success) {
            allSuccess = false;
            alert(`Error updating opportunity ${opportunityId}: ${result.error}`);
            break;
          }
        }
      }
      
      if (allSuccess) {
        await fetchOpportunities();
        setIsEditing(false);
        setEditingData({});
        setSelectedRows([]);
        alert('Opportunity(ies) updated successfully!');
      }
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewOpportunity(initialNewOpportunity);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingData({});
  };

  const handleNewOpportunityChange = (field, value) => {
    // Phone number validation - only allow numbers, spaces, +, -, (, )
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) {
        return; // Ignore input if it contains non-numeric characters
      }
    }
    setNewOpportunity(prev => ({ ...prev, [field]: value }));
  };

  const handleEditingChange = (opportunityId, field, value) => {
    // Phone number validation - only allow numbers, spaces, +, -, (, )
    if (field === 'phoneNumber') {
      const phoneRegex = /^[0-9+\-() ]*$/;
      if (!phoneRegex.test(value)) {
        return; // Ignore input if it contains non-numeric characters
      }
    }
    setEditingData(prev => {
      const current = prev[opportunityId] || opportunities.find(opportunity => opportunity.id === opportunityId);
      return { ...prev, [opportunityId]: { ...current, [field]: value } };
    });
  };

  const handleEdit = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one opportunity to edit');
      return;
    }

    // Check if any selected opportunities are locked
    const lockedOpportunities = selectedRows.filter(opportunityId => {
      const opportunity = opportunities.find(o => o.id === opportunityId);
      return opportunity && isRowLocked(opportunity);
    });

    if (lockedOpportunities.length > 0) {
      alert('Cannot edit won opportunities. Won opportunities are locked and cannot be modified.');
      return;
    }

    setIsEditing(true);
    const initialEditingData = {};
    selectedRows.forEach(opportunityId => {
      const opportunity = opportunities.find(o => o.id === opportunityId);
      if (opportunity) {
        initialEditingData[opportunityId] = { ...opportunity };
      }
    });
    setEditingData(initialEditingData);
  };

  // Mark selected opportunities as Won
  const handleWon = () => {
  if (selectedRows.length === 0) {
    alert('Please select an opportunity to mark as won');
    return;
  }

  if (selectedRows.length > 1) {
    alert('Please select only one opportunity at a time to mark as won');
    return;
  }

  const selectedOpportunity = opportunities.find(opp => opp.id === selectedRows[0]);
  
  if (!selectedOpportunity) {
    alert('Selected opportunity not found');
    return;
  }

  // Check if opportunity is already won
  if (selectedOpportunity.status === 'Won') {
    alert('This opportunity is already won and has a sales quotation. You cannot mark it as won again.');
    return;
  }

  // Prepare sales quotation data from opportunity
  setWonData({
    opportunityId: selectedOpportunity.id || '',
    salesQuotationType: selectedOpportunity.opportunityType || 'Individual',
    name: selectedOpportunity.name || '',
    phoneNumber: selectedOpportunity.phoneNumber || '',
    email: selectedOpportunity.email || '',
    address: selectedOpportunity.address || '',
    jobTitle: selectedOpportunity.jobTitle || '',
    salesQuotationSourceId: selectedOpportunity.opportunitySourceId || '',
    salesQuotationSubject: selectedOpportunity.opportunitySubject || '',
    note: selectedOpportunity.note || ''
  });

  setIsWonPopupOpen(true);
};
// Add handler for won data changes
const handleWonDataChange = (field, value) => {
  setWonData(prev => ({
    ...prev,
    [field]: value
  }));
};

// Add handler for won cancel
const handleWonCancel = () => {
  setIsWonPopupOpen(false);
  setWonData(null);
};
// Add handler for won save
const handleWonSave = async () => {
  console.log('Won Data before validation:', wonData);
  
  // Validate required fields - only the sales quotation specific fields need validation
  // Other fields are already populated from the opportunity
  if (!wonData.salesQuotationSubject || !wonData.salesQuotationSubject.trim()) {
    alert('Please fill in the Sales Quotation Subject field');
    return;
  }

  try {
    // Prepare sales quotation data
    const salesQuotationData = {
      salesQuotationType: wonData.salesQuotationType || 'Individual',
      name: wonData.name || '',
      phoneNumber: wonData.phoneNumber || '',
      email: wonData.email || '',
      address: wonData.address || '',
      jobTitle: wonData.jobTitle || '',
      salesQuotationSourceId: wonData.salesQuotationSourceId || '',
      salesQuotationSubject: wonData.salesQuotationSubject,
      note: wonData.note || '',
      opportunityId: parseInt(wonData.opportunityId)
    };

    console.log('Creating sales quotation with data:', salesQuotationData);

    // Create the Sales Quotation
    const quotationResult = await salesQuotationService.createSalesQuotation(salesQuotationData);

    if (!quotationResult.success) {
      // Check if error is due to existing sales quotation
      if (quotationResult.error.includes('Already there is SalesQuotation related with this opportunity Id')) {
        alert('This opportunity already has a sales quotation. You cannot create another one.');
      } else {
        alert(`Failed to create sales quotation: ${quotationResult.error}`);
      }
      console.error('Sales quotation creation failed:', quotationResult);
      return;
    }

    console.log('Sales quotation created successfully:', quotationResult.data);

    // Update opportunity status to Won
    const selectedOpportunity = opportunities.find(opp => opp.id === wonData.opportunityId);
    if (selectedOpportunity) {
      const updateData = {
        opportunityType: selectedOpportunity.opportunityType,
        name: selectedOpportunity.name,
        phoneNumber: selectedOpportunity.phoneNumber,
        email: selectedOpportunity.email,
        address: selectedOpportunity.address,
        jobTitle: selectedOpportunity.jobTitle,
        opportunitySourceId: selectedOpportunity.opportunitySourceId,
        opportunitySubject: selectedOpportunity.opportunitySubject,
        budgetRangeId: selectedOpportunity.budgetRangeId,
        status: 'Won',
        note: selectedOpportunity.note,
        nextFollowUpDate: selectedOpportunity.nextFollowUpDate,
        prospectId: selectedOpportunity.prospectId
      };

      const opportunityUpdateResult = await opportunityService.updateOpportunity(wonData.opportunityId, updateData);

      if (!opportunityUpdateResult.success) {
        alert(`Sales quotation created but failed to update opportunity status: ${opportunityUpdateResult.error}`);
      } else {
        alert('Opportunity marked as won and sales quotation created successfully!');
      }
    }

    // Refresh opportunities and close popup
    await fetchOpportunities();
    handleWonCancel();
    setSelectedRows([]);

  } catch (error) {
    console.error('Error during won process:', error);
    alert(`An error occurred: ${error.message}`);
  }
};

  const handleDelete = async () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one opportunity to delete');
      return;
    }
    
    if (window.confirm(`Are you sure you want to delete ${selectedRows.length} opportunity(ies)?`)) {
      let allSuccess = true;
      
      for (const opportunityId of selectedRows) {
        const result = await opportunityService.deleteOpportunity(opportunityId);
        
        if (!result.success) {
          allSuccess = false;
          alert(`Error deleting opportunity ${opportunityId}: ${result.error}`);
          break;
        }
      }
      
      if (allSuccess) {
        await fetchOpportunities();
        setSelectedRows([]);
        alert('Opportunity(ies) deleted successfully!');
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
    await fetchOpportunities();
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
      'Pending': '#3498db',
      'Postponed': '#f39c12',
      'Won': '#27ae60',
      'Lost': '#95a5a6'
    };
    return colors[status] || '#95a5a6';
  };

  // Check if field is mandatory (email is optional)
  const isMandatoryField = (field) => {
    const mandatoryFields = ['opportunityType', 'name', 'phoneNumber', 'opportunitySourceId', 'opportunitySubject', 'budgetRangeId', 'status'];
    return mandatoryFields.includes(field);
  };

  // Check if row is locked (status is Won)
  const isRowLocked = (opportunity) => {
    return opportunity.status === 'Won';
  };

  // Check if field is non-editable
  const isNonEditableField = (field) => {
    const nonEditableFields = ['createdDate', 'createdBy', 'modifiedDate', 'modifiedBy'];
    return nonEditableFields.includes(field);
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
  const renderCell = (opportunity, column, isEditing, editData) => {
    const value = column.key === 'opportunityId' ? opportunity.id : opportunity[column.key];

    if (!isEditing) {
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
    const editValue = column.key === 'opportunityId' ? editData.id : editData[column.key];

    // Non-editable fields
    if (isNonEditableField(column.key)) {
      return <span className="cell-content non-editable" title={editValue}>{editValue || '-'}</span>;
    }

    if (column.key === 'opportunityId') {
      return <input type="text" value={editValue} className="editable-input" disabled />;
    } else if (column.key === 'status') {
      return (
        <select
          value={editData.status || 'Postponed'}
          onChange={(e) => handleEditingChange(opportunity.id, column.key, e.target.value)}
          className="editable-select"
          required={isMandatoryField(column.key)}
        >
          {statusOptions.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      );
    } else if (column.key === 'opportunityType') {
      return (
        <select
          value={editData.opportunityType || 'Individual'}
          onChange={(e) => handleEditingChange(opportunity.id, column.key, e.target.value)}
          className="editable-select"
          required={isMandatoryField(column.key)}
        >
          {opportunityTypeOptions.map(type => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      );
    } else if (column.key === 'opportunitySource') {
      return (
        <select
          value={editData.opportunitySourceId || ''}
          onChange={(e) => {
            const selectedSource = sources.find(s => s.id === parseInt(e.target.value));
            handleEditingChange(opportunity.id, 'opportunitySourceId', e.target.value);
            if (selectedSource) {
              handleEditingChange(opportunity.id, 'opportunitySource', selectedSource.value);
            }
          }}
          className="editable-select"
          required={isMandatoryField('opportunitySourceId')}
        >
          <option value="">Select Source</option>
          {sources.map(source => (
            <option key={source.id} value={source.id}>{source.value}</option>
          ))}
        </select>
      );
    } else if (column.key === 'budgetRange') {
      return (
        <select
          value={editData.budgetRangeId || ''}
          onChange={(e) => {
            const selectedBudget = budgetRanges.find(b => b.id === parseInt(e.target.value));
            handleEditingChange(opportunity.id, 'budgetRangeId', e.target.value);
            if (selectedBudget) {
              handleEditingChange(opportunity.id, 'budgetRange', selectedBudget.value);
            }
          }}
          className="editable-select"
          required={isMandatoryField('budgetRangeId')}
        >
          <option value="">Select Budget Range</option>
          {budgetRanges.map(budget => (
            <option key={budget.id} value={budget.id}>{budget.value}</option>
          ))}
        </select>
      );
    } else if (column.key === 'note') {
      return (
        <textarea
          value={editValue || ''}
          onChange={(e) => handleEditingChange(opportunity.id, column.key, e.target.value)}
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
          onChange={(e) => handleEditingChange(opportunity.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Optional date"
        />
      );
    } else if (column.key === 'email') {
      return (
        <input
          type="email"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(opportunity.id, column.key, e.target.value)}
          className="editable-input"
          placeholder="Email"
          required={isMandatoryField(column.key)}
        />
      );
    } else if (column.key === 'phoneNumber') {
      return (
        <input
          type="tel"
          value={editValue || ''}
          onChange={(e) => handleEditingChange(opportunity.id, column.key, e.target.value)}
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
          onChange={(e) => handleEditingChange(opportunity.id, column.key, e.target.value)}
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
          onChange={(e) => handleEditingChange(opportunity.id, column.key, e.target.value)}
          className="editable-input"
          placeholder={isMandatoryField(column.key) ? 'Required' : 'Optional'}
          required={isMandatoryField(column.key)}
        />
      );
    }
  };

  if (isLoading) {
    return (
      <div className="opportunities-page">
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
          <p>Loading opportunities...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="opportunities-page">
      <div className="page-header">
        <h1>Opportunities</h1>
        <div className="button-group">
          {!isCreating && !isEditing ? (
            <>
              <button className="btn create-btn" onClick={handleCreate} type="button">Create</button>
              <button className="btn edit-btn" onClick={handleEdit} type="button">Edit</button>
              <button className="btn won-btn" onClick={handleWon} type="button" title="Mark as Won">
                Won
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
          <table className="opportunities-table" ref={tableRef}>
            <thead>
              <tr>
                <th className="select-column">
                  <input
                    type="checkbox"
                    checked={selectedRows.length === filteredOpportunities.length && filteredOpportunities.length > 0}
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
                <tr className="new-opportunity-row">
                  <td></td>
                  {columnDefinitions.map(col => visibleColumns[col.key] && (
                    <td key={col.key} className={isNonEditableField(col.key) ? 'non-editable-cell' : ''}>
                      {col.key === 'opportunityId' ? (
                        <input type="text" value={newOpportunity.id} className="editable-input" disabled />
                      ) : col.key === 'status' ? (
                        <select
                          value={newOpportunity.status}
                          onChange={(e) => handleNewOpportunityChange('status', e.target.value)}
                          className="editable-select"
                          required={isMandatoryField(col.key)}
                        >
                          <option value="">Select Status</option>
                          {statusOptions.map(status => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      ) : col.key === 'opportunityType' ? (
                        <select
                          value={newOpportunity.opportunityType}
                          onChange={(e) => handleNewOpportunityChange('opportunityType', e.target.value)}
                          className="editable-select"
                          required={isMandatoryField(col.key)}
                        >
                          <option value="">Select Type</option>
                          {opportunityTypeOptions.map(type => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                      ) : col.key === 'opportunitySource' ? (
                        <select
                          value={newOpportunity.opportunitySourceId}
                          onChange={(e) => {
                            const selectedSource = sources.find(s => s.id === parseInt(e.target.value));
                            handleNewOpportunityChange('opportunitySourceId', e.target.value);
                            if (selectedSource) {
                              handleNewOpportunityChange('opportunitySource', selectedSource.value);
                            }
                          }}
                          className="editable-select"
                          required={isMandatoryField('opportunitySourceId')}
                        >
                          <option value="">Select Source</option>
                          {sources.map(source => (
                            <option key={source.id} value={source.id}>{source.value}</option>
                          ))}
                        </select>
                      ) : col.key === 'budgetRange' ? (
                        <select
                          value={newOpportunity.budgetRangeId}
                          onChange={(e) => {
                            const selectedBudget = budgetRanges.find(b => b.id === parseInt(e.target.value));
                            handleNewOpportunityChange('budgetRangeId', e.target.value);
                            if (selectedBudget) {
                              handleNewOpportunityChange('budgetRange', selectedBudget.value);
                            }
                          }}
                          className="editable-select"
                          required={isMandatoryField('budgetRangeId')}
                        >
                          <option value="">Select Budget Range</option>
                          {budgetRanges.map(budget => (
                            <option key={budget.id} value={budget.id}>{budget.value}</option>
                          ))}
                        </select>
                      ) : col.key === 'note' ? (
                        <textarea
                          value={newOpportunity[col.key] || ''}
                          onChange={(e) => handleNewOpportunityChange(col.key, e.target.value)}
                          placeholder="Optional note"
                          className="editable-textarea"
                          rows="2"
                        />
                      ) : col.key.includes('Date') && !isNonEditableField(col.key) ? (
                        <input
                          type="date"
                          value={newOpportunity[col.key] || ''}
                          onChange={(e) => handleNewOpportunityChange(col.key, e.target.value)}
                          className="editable-input"
                          placeholder="Optional date"
                        />
                      ) : col.key === 'email' ? (
                        <input
                          type="email"
                          value={newOpportunity[col.key] || ''}
                          onChange={(e) => handleNewOpportunityChange(col.key, e.target.value)}
                          placeholder="Email"
                          className="editable-input"
                          required={isMandatoryField(col.key)}
                        />
                      ) : col.key === 'phoneNumber' ? (
                        <input
                          type="tel"
                          value={newOpportunity[col.key] || ''}
                          onChange={(e) => handleNewOpportunityChange(col.key, e.target.value)}
                          placeholder="Phone number"
                          className="editable-input"
                          required={isMandatoryField(col.key)}
                        />
                      ) : col.key === 'name' ? (
                        <input
                          type="text"
                          value={newOpportunity[col.key] || ''}
                          onChange={(e) => handleNewOpportunityChange(col.key, e.target.value)}
                          placeholder="Name"
                          className="editable-input"
                          required={isMandatoryField(col.key)}
                        />
                      ) : isNonEditableField(col.key) ? (
                        <span className="cell-content non-editable" title={newOpportunity[col.key]}>{newOpportunity[col.key] || '-'}</span>
                      ) : (
                        <input
                          type="text"
                          value={newOpportunity[col.key] || ''}
                          onChange={(e) => handleNewOpportunityChange(col.key, e.target.value)}
                          placeholder={isMandatoryField(col.key) ? 'Required' : 'Optional'}
                          className="editable-input"
                          required={isMandatoryField(col.key)}
                        />
                      )}
                    </td>
                  ))}
                </tr>
              )}
              {filteredOpportunities.length > 0 ? (
                filteredOpportunities.map((opportunity) => {
                  const isSelected = selectedRows.includes(opportunity.id);
                  const editData = editingData[opportunity.id] || opportunity;

                  return (
                    <tr
                      key={opportunity.id}
                      className={`${isSelected ? 'selected-row' : ''} ${isEditing ? 'editing-row' : ''}`}
                    >
                      <td className="select-column">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(opportunity.id)}
                          className="select-checkbox"
                        />
                      </td>
                      {columnDefinitions.map(col => visibleColumns[col.key] && (
                        <td key={col.key} className={`${col.key === 'opportunityId' ? 'opportunity-id' : ''} ${isNonEditableField(col.key) ? 'non-editable-cell' : ''}`}>
                          {renderCell(opportunity, col, isEditing, editData)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : (
                !isCreating && (
                  <tr>
                    <td colSpan={Object.values(visibleColumns).filter(v => v).length + 1} className="no-data">
                      No opportunities found matching the filters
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
      {/* Won Popup - Mark Opportunity as Won */}
{isWonPopupOpen && wonData && (
  <>
    <div className="popup-overlay" onClick={handleWonCancel}></div>
    <div className="ai-popup qualify-popup">
      <div className="popup-header">
        <h2>Mark Opportunity as Won</h2>
        <button className="close-btn" onClick={handleWonCancel} type="button">×</button>
      </div>
      <div className="popup-content">
        <p className="popup-description">
          Converting Opportunity: <strong>{wonData.name}</strong>
          <br />
          Creating Sales Quotation for this opportunity:
        </p>
        <div className="qualify-form">
          <div className="form-row">
            <div className="form-group">
              <label>Type</label>
              <input
                type="text"
                value={wonData.salesQuotationType}
                className="editable-input"
                disabled
                style={{ backgroundColor: '#f5f5f5' }}
              />
            </div>
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                value={wonData.name}
                className="editable-input"
                disabled
                style={{ backgroundColor: '#f5f5f5' }}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="text"
                value={wonData.phoneNumber}
                className="editable-input"
                disabled
                style={{ backgroundColor: '#f5f5f5' }}
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="text"
                value={wonData.email || ''}
                className="editable-input"
                disabled
                style={{ backgroundColor: '#f5f5f5' }}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Address</label>
              <input
                type="text"
                value={wonData.address || ''}
                className="editable-input"
                disabled
                style={{ backgroundColor: '#f5f5f5' }}
              />
            </div>
            <div className="form-group">
              <label>Job Title</label>
              <input
                type="text"
                value={wonData.jobTitle || ''}
                className="editable-input"
                disabled
                style={{ backgroundColor: '#f5f5f5' }}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Source</label>
              <select
                value={wonData.salesQuotationSourceId}
                className="editable-select"
                disabled
                style={{ backgroundColor: '#f5f5f5' }}
              >
                <option value="">Select Source</option>
                {sources.map(source => (
                  <option key={source.id} value={source.id}>{source.value}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Sales Quotation Subject <span className="required">*</span></label>
              <input
                type="text"
                value={wonData.salesQuotationSubject}
                onChange={(e) => handleWonDataChange('salesQuotationSubject', e.target.value)}
                placeholder="Enter sales quotation subject"
                className="editable-input"
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group" style={{ flex: '1 1 100%' }}>
              <label>Note (Optional)</label>
              <textarea
                value={wonData.note || ''}
                onChange={(e) => handleWonDataChange('note', e.target.value)}
                placeholder="Enter additional notes"
                className="editable-textarea"
                rows="3"
              />
            </div>
          </div>
          <div className="button-group" style={{ marginTop: '20px', justifyContent: 'flex-end' }}>
            <button type="button" className="btn save-btn" onClick={handleWonSave}>
              Mark as Won & Create Sales Quotation
            </button>
            <button type="button" className="btn cancel-btn" onClick={handleWonCancel}>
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

export default Opportunities;