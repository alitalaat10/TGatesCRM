// src/pages/sources.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import sourceService from '../services/sourceService';
import './sources.css';
import aiService from '../services/aiService';

function Sources() {
  // Default visible columns
  const defaultVisibleColumns = {
    source: true
  };

  // Initial new source data
  const initialNewSource = {
    id: '',
    source: ''
  };

  // Column definitions with default widths
  const initialColumnDefinitions = [
    { key: 'source', label: 'Sources', sortable: true, width: 400 }
  ];
const AI_SYSTEM_PROMPT = "@\"You are a function calling assistant. Analyze the user input and determine which function to call.\n\nFunctions available:\n- CreateSource - for creating Source\n- UpdateSource - for updating Source\n- DeleteSource - for deleting Source\n- GetSource - for retrieving Source\n- GetAllSources - for retrieving all Sources\n\nReturn ONLY a JSON object like:\n{\"function\": \"FunctionName\", \"parameters\": {\"param1\": \"value1\"}}\n\nExamples:\n'create source with value Facebook Ads' -> {\"function\": \"CreateSource\", \"parameters\": {\"value\":\"Facebook Ads\"}}\n\n'update source id 2 with value Google Campaign' -> {\"function\": \"UpdateSource\", \"parameters\": {\"sourceid\":\"2\",\"value\":\"Google Campaign\"}}\n\n'delete source with id 3' -> {\"function\": \"DeleteSource\", \"parameters\": {\"sourceid\":\"3\"}}\n\n'get source with id 1' -> {\"function\": \"GetSource\", \"parameters\": {\"sourceid\":\"1\"}}\n\n'get all sources' -> {\"function\": \"GetAllSources\", \"parameters\": {}}\"";
  // State Management
  const [visibleColumns] = useState(defaultVisibleColumns);
  const [columnDefinitions, setColumnDefinitions] = useState(initialColumnDefinitions);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  const [isAIPopupOpen, setIsAIPopupOpen] = useState(false);
  const [command, setCommand] = useState('');
  const [filters, setFilters] = useState({});
  const [searchTerms, setSearchTerms] = useState({});
  const [openFilter, setOpenFilter] = useState(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [editingData, setEditingData] = useState({});
  const [newSource, setNewSource] = useState(initialNewSource);
  const [sources, setSources] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [, setIsResizing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
const [mediaRecorder, setMediaRecorder] = useState(null);
const [audioChunks, setAudioChunks] = useState([]);
const [isProcessing, setIsProcessing] = useState(false);
const [aiResponse, setAiResponse] = useState(null);


  const filterButtonRefs = useRef({});
  const tableRef = useRef(null);
  const headerCellRefs = useRef({});

  // Fetch sources from API
  useEffect(() => {
    fetchSources();
  }, []);

  const fetchSources = async () => {
    setIsLoading(true);
    const result = await sourceService.getAllSources();
    
    if (result.success) {
      // Transform API data to match our format (value -> source)
      const transformedData = result.data.map(item => ({
        id: item.id,
        source: item.value
      }));
      setSources(transformedData);
    } else {
      alert(`Error: ${result.error}`);
      setSources([]);
    }
    setIsLoading(false);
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
    const values = sources
      .map(source => source[key]?.toString() || '')
      .filter(val => val !== '');
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }, [sources]);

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

  // Get sorted and filtered sources
  const getSortedAndFilteredSources = () => {
    let filtered = sources.filter(source => {
      return Object.keys(filters).every(key => {
        if (filters[key].length === 0) return true;
        const value = source[key];
        return filters[key].includes(value);
      });
    });

    if (sortConfig.direction) {
      filtered.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  };

  const filteredSources = getSortedAndFilteredSources();
  const totalLines = filteredSources.length + (isCreating ? 1 : 0);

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
  const handleSelectRow = (sourceId) => {
    setSelectedRows(prev =>
      prev.includes(sourceId)
        ? prev.filter(id => id !== sourceId)
        : [...prev, sourceId]
    );
  };

  const handleSelectAllRows = () => {
    setSelectedRows(
      selectedRows.length === filteredSources.length
        ? []
        : filteredSources.map(source => source.id)
    );
  };

  // CRUD operations
  const handleCreate = () => {
    setIsCreating(true);
    setNewSource(initialNewSource);
  };

  const handleSave = async () => {
    // Validate mandatory fields
    const mandatoryFields = ['source'];
    const missingFields = mandatoryFields.filter(field => {
      const value = isCreating ? newSource[field] : editingData[selectedRows[0]]?.[field];
      return !value || value.toString().trim() === '';
    });

    if (missingFields.length > 0) {
      alert(`Please fill all mandatory fields: ${missingFields.join(', ')}`);
      return;
    }

    if (isCreating) {
      // Create new source - transform source -> value for API
      const result = await sourceService.createSource({ 
        value: newSource.source 
      });
      
      if (result.success) {
        await fetchSources();
        setIsCreating(false);
        setNewSource(initialNewSource);
        alert('Source created successfully!');
      } else {
        alert(`Error: ${result.error}`);
      }
    } else if (isEditing) {
      // Update existing sources
      let allSuccess = true;
      
      for (const sourceId of selectedRows) {
        if (editingData[sourceId]) {
          // Transform source -> value for API
          const result = await sourceService.updateSource(sourceId, {
            id: sourceId,
            value: editingData[sourceId].source
          });
          
          if (!result.success) {
            allSuccess = false;
            alert(`Error updating source ${sourceId}: ${result.error}`);
            break;
          }
        }
      }
      
      if (allSuccess) {
        await fetchSources();
        setIsEditing(false);
        setEditingData({});
        setSelectedRows([]);
        alert('Source(s) updated successfully!');
      }
    }
  };

  const handleCancelCreate = () => {
    setIsCreating(false);
    setNewSource(initialNewSource);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingData({});
  };

  const handleNewSourceChange = (field, value) => {
    setNewSource(prev => ({ ...prev, [field]: value }));
  };

  const handleEditingChange = (sourceId, field, value) => {
    setEditingData(prev => {
      const current = prev[sourceId] || sources.find(source => source.id === sourceId);
      return { ...prev, [sourceId]: { ...current, [field]: value } };
    });
  };

  const handleEdit = () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one source to edit');
      return;
    }
    setIsEditing(true);
    const initialEditingData = {};
    selectedRows.forEach(sourceId => {
      const source = sources.find(s => s.id === sourceId);
      if (source) {
        initialEditingData[sourceId] = { ...source };
      }
    });
    setEditingData(initialEditingData);
  };

  const handleDelete = async () => {
    if (selectedRows.length === 0) {
      alert('Please select at least one source to delete');
      return;
    }
    
    if (window.confirm(`Are you sure you want to delete ${selectedRows.length} source(s)?`)) {
      let allSuccess = true;
      
      for (const sourceId of selectedRows) {
        const result = await sourceService.deleteSource(sourceId);
        if (!result.success) {
          allSuccess = false;
          alert(`Error deleting source ${sourceId}: ${result.error}`);
          break;
        }
      }
      
      if (allSuccess) {
        await fetchSources();
        setSelectedRows([]);
        alert('Source(s) deleted successfully!');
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
    await fetchSources();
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

  // Render table cell
  const renderCell = (source, column, isEditingRow, editData) => {
    const value = source[column.key];

    if (!isEditingRow) {
      return <span className="cell-content" title={value}>{value || '-'}</span>;
    }

    const editValue = editData[column.key];

    return (
      <input
        type="text"
        value={editValue || ''}
        onChange={(e) => handleEditingChange(source.id, column.key, e.target.value)}
        className="editable-input"
        placeholder="Required"
        required
      />
    );
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="sources-page">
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
          <p>Loading sources...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="sources-page">
      <div className="page-header">
        <h1>Sources</h1>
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

      <div className="table-container">
        <table className="sources-table" ref={tableRef}>
          <thead>
            <tr>
              <th className="select-column">
                <input
                  type="checkbox"
                  checked={selectedRows.length === filteredSources.length && filteredSources.length > 0}
                  onChange={handleSelectAllRows}
                  className="select-checkbox"
                />
              </th>
              {columnDefinitions.map(col => visibleColumns[col.key] && (
                <th
                  key={col.key}
                  style={{ width: `${col.width}px` }}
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
              <tr className="new-source-row">
                <td></td>
                {columnDefinitions.map(col => visibleColumns[col.key] && (
                  <td key={col.key}>
                    <input
                      type="text"
                      value={newSource[col.key] || ''}
                      onChange={(e) => handleNewSourceChange(col.key, e.target.value)}
                      placeholder="Enter source name"
                      className="editable-input"
                      required
                    />
                  </td>
                ))}
              </tr>
            )}
            {filteredSources.length > 0 ? (
              filteredSources.map((source) => {
                const isSelected = selectedRows.includes(source.id);
                const editData = editingData[source.id] || source;

                return (
                  <tr
                    key={source.id}
                    className={`${isSelected ? 'selected-row' : ''} ${isEditing ? 'editing-row' : ''}`}
                  >
                    <td className="select-column">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleSelectRow(source.id)}
                        className="select-checkbox"
                      />
                    </td>
                    {columnDefinitions.map(col => visibleColumns[col.key] && (
                      <td key={col.key}>
                        {renderCell(source, col, isEditing, editData)}
                      </td>
                    ))}
                  </tr>
                );
              })
            ) : (
              !isCreating && (
                <tr>
                  <td colSpan={Object.values(visibleColumns).filter(v => v).length + 1} className="no-data">
                    No sources found matching the filters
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

export default Sources;