import React, { useState, useEffect, useRef } from 'react';
import './salesInvoices.css';
import aiService from '../services/aiService';

function SalesInvoices() {
  const [isAIPopupOpen, setIsAIPopupOpen] = useState(false);
  const [command, setCommand] = useState('');
  const [filters, setFilters] = useState({
    invoiceId: [],
    name: [],
    items: [],
    quantity: [],
    price: [],
    total: []
  });
  const [searchTerms, setSearchTerms] = useState({
    invoiceId: '',
    name: '',
    items: '',
    quantity: '',
    price: '',
    total: ''
  });
  const [openFilter, setOpenFilter] = useState(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const filterButtonRefs = useRef({});
  
  const [allInvoices, setAllInvoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedInvoices, setSelectedInvoices] = useState([]);
  const [isInlineEditing, setIsInlineEditing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editFormData, setEditFormData] = useState({
    customerName: '',
    itemName: '',
    quantity: 0,
    price: 0
  });
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [aiResponse, setAiResponse] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const audioChunksRef = useRef([]);

  const BASE_URL = 'https://tgates-ai.runasp.net';

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${BASE_URL}/api/Invoices`);

      if (!response.ok) {
        throw new Error(`Error fetching invoices: ${response.status}`);
      }

      const data = await response.json();
      
      if (!Array.isArray(data)) {
        console.warn('Expected array but got:', typeof data);
        setAllInvoices([]);
        return;
      }
      
      const transformedData = data.map((invoice, idx) => {
        const invoiceNum = invoice?.invoiceNumber ?? idx + 1;
        const custName = invoice?.name || invoice?.customerName || 'N/A';
        const item = invoice?.itemName || invoice?.items || 'N/A';
        const qty = Number(invoice?.quantity) || 0;
        const prc = Number(invoice?.price) || 0;
        
        return {
          id: `INV-${String(invoiceNum).padStart(3, '0')}`,
          invoiceNumber: Number(invoiceNum),
          name: String(custName),
          items: String(item),
          quantity: qty,
          price: prc,
          total: qty * prc
        };
      });
      
      setAllInvoices(transformedData);
    } catch (err) {
      setError(String(err?.message || 'Failed to fetch invoices'));
      console.error('Fetch error:', err);
      setAllInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const getUniqueValues = (key) => {
    const columnMap = {
      invoiceId: 'id',
      name: 'name',
      items: 'items',
      quantity: 'quantity',
      price: 'price',
      total: 'total'
    };

    const actualKey = columnMap[key];
    
    try {
      const values = allInvoices
        .map(invoice => {
          const value = invoice?.[actualKey];
          
          if (value == null) return '';
          
          if (key === 'price' || key === 'total') {
            return `$${Number(value).toFixed(2)}`;
          }
          return String(value);
        })
        .filter(val => val !== '');

      return [...new Set(values)].sort((a, b) => String(a).localeCompare(String(b)));
    } catch (err) {
      console.error('getUniqueValues error:', err);
      return [];
    }
  };

  const getFilteredOptions = (column) => {
    const allOptions = getUniqueValues(column);
    const searchTerm = String(searchTerms?.[column] || '').toLowerCase();
    
    if (!searchTerm) return allOptions;
    
    return allOptions.filter(option => 
      String(option).toLowerCase().includes(searchTerm)
    );
  };

  const filteredInvoices = allInvoices.filter(invoice => {
    const checkFilter = (filterArray, value) => {
      return filterArray.length === 0 || filterArray.includes(String(value));
    };

    return (
      checkFilter(filters.invoiceId, invoice.id) &&
      checkFilter(filters.name, invoice.name) &&
      checkFilter(filters.items, invoice.items) &&
      checkFilter(filters.quantity, String(invoice.quantity)) &&
      checkFilter(filters.price, `$${Number(invoice.price).toFixed(2)}`) &&
      checkFilter(filters.total, `$${Number(invoice.total).toFixed(2)}`)
    );
  });

  const totalQuantity = filteredInvoices.reduce((sum, inv) => sum + (Number(inv?.quantity) || 0), 0);
  const totalAmount = filteredInvoices.reduce((sum, inv) => sum + (Number(inv?.total) || 0), 0);
  const totalLines = filteredInvoices.length;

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
    setSearchTerms(prev => ({ ...prev, [column]: String(value) }));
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
        if (filterButtonRefs.current?.[column]) {
          const rect = filterButtonRefs.current[column].getBoundingClientRect();
          setDropdownPosition({
            top: rect.bottom + window.scrollY + 8,
            left: rect.right - 240
          });
        }
      }, 0);
    }
  };

  const handleSelectInvoice = (invoice) => {
    setSelectedInvoices(prev => {
      const isSelected = prev.some(inv => inv.id === invoice.id);
      if (isSelected) {
        return prev.filter(inv => inv.id !== invoice.id);
      } else {
        return [...prev, invoice];
      }
    });
  };

  const handleSelectAllInvoices = () => {
    if (selectedInvoices.length === filteredInvoices.length) {
      setSelectedInvoices([]);
    } else {
      setSelectedInvoices([...filteredInvoices]);
    }
  };

  const handleCreate = () => {
    setIsCreating(true);
    setIsInlineEditing(false);
    setSelectedInvoice(null);
    setSelectedInvoices([]);
    setEditFormData({ customerName: '', itemName: '', quantity: 0, price: 0 });
  };

  const handleEdit = () => {
    if (selectedInvoices.length === 0) {
      alert('Please select an invoice to edit');
      return;
    }
    if (selectedInvoices.length > 1) {
      alert('Please select only one invoice to edit');
      return;
    }
    const invoice = selectedInvoices[0];
    setSelectedInvoice(invoice);
    setIsInlineEditing(true);
    setIsCreating(false);
    setEditFormData({
      customerName: String(invoice.name || ''),
      itemName: String(invoice.items || ''),
      quantity: Number(invoice.quantity || 0),
      price: Number(invoice.price || 0)
    });
  };

  const handleCancelEdit = () => {
    setIsInlineEditing(false);
    setIsCreating(false);
    setEditFormData({ customerName: '', itemName: '', quantity: 0, price: 0 });
  };

  const handleSaveInline = async () => {
    setLoading(true);
    try {
      if (isCreating) {
        const response = await fetch(`${BASE_URL}/api/Invoices`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editFormData)
        });
        if (!response.ok) throw new Error(`Error creating invoice: ${response.status}`);
        alert('Invoice created successfully');
      } else if (isInlineEditing) {
        const response = await fetch(`${BASE_URL}/api/Invoices/${selectedInvoice.invoiceNumber}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editFormData)
        });
        if (!response.ok) throw new Error(`Error updating invoice: ${response.status}`);
        alert('Invoice updated successfully');
      }
      setIsInlineEditing(false);
      setIsCreating(false);
      setSelectedInvoice(null);
      setSelectedInvoices([]);
      await fetchInvoices();
    } catch (err) {
      alert(String(err?.message || 'Failed to save invoice'));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (selectedInvoices.length === 0) {
      alert('Please select at least one invoice to delete');
      return;
    }
    
    const invoiceText = selectedInvoices.length === 1 
      ? `invoice ${selectedInvoices[0].id}` 
      : `${selectedInvoices.length} invoices`;
    
    if (!window.confirm(`Are you sure you want to delete ${invoiceText}?`)) return;

    setLoading(true);
    try {
      for (const invoice of selectedInvoices) {
        const response = await fetch(`${BASE_URL}/api/Invoices/${invoice.invoiceNumber}`, {
          method: 'DELETE'
        });
        if (!response.ok) throw new Error(`Error deleting invoice ${invoice.id}: ${response.status}`);
      }
      alert(`Successfully deleted ${selectedInvoices.length} invoice(s)`);
      setSelectedInvoices([]);
      setSelectedInvoice(null);
      await fetchInvoices();
    } catch (err) {
      alert(String(err?.message || 'Failed to delete invoice(s)'));
    } finally {
      setLoading(false);
    }
  };

  const handleRowClick = (invoice, e) => {
    if (e.target.type === 'checkbox') return;
    if (!isCreating && !isInlineEditing) {
      handleSelectInvoice(invoice);
    }
  };

  const handleAIClick = () => {
    setIsAIPopupOpen(true);
    setAiResponse('');
    setError('');
  };

  const handleClosePopup = () => {
    setIsAIPopupOpen(false);
    setCommand('');
    setAiResponse('');
    setError('');
    if (isRecording && mediaRecorder) {
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };

  const handleSubmitCommand = async (e) => {
    e.preventDefault();
    if (!command.trim()) return;

    setIsProcessing(true);
    setError('');
    setAiResponse('');

    try {
      const response = await fetch(`${BASE_URL}/api/ai/process-command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: command.trim() })
      });

      if (!response.ok) throw new Error(`Error: ${response.status}`);

      const data = await response.json();
      
      let responseText = 'Command executed successfully! Table updated.';
      
      if (data && typeof data.message === 'string') {
        responseText = data.message;
      } else if (typeof data === 'string') {
        responseText = data;
      }
      
      setAiResponse(responseText);
      setCommand('');
      await fetchInvoices();
    } catch (err) {
      setError(String(err?.message || 'Failed to process command'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVoiceClick = async () => {
    if (isRecording) {
      if (mediaRecorder?.state === 'recording') {
        mediaRecorder.stop();
      }
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/wav';
        const recorder = new MediaRecorder(stream, { mimeType });
        audioChunksRef.current = [];

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) audioChunksRef.current.push(event.data);
        };

        recorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
          stream.getTracks().forEach(track => track.stop());
          await handleAudioUpload(audioBlob, mimeType);
        };

        recorder.start();
        setMediaRecorder(recorder);
        setIsRecording(true);
      } catch (err) {
        setError('Failed to access microphone');
      }
    }
  };

  const handleAudioUpload = async (audioBlob, mimeType) => {
    setIsProcessing(true);
    setError('');

    try {
      const formData = new FormData();
      const ext = mimeType.includes('webm') ? 'webm' : 'wav';
      formData.append('audioFile', audioBlob, `recording.${ext}`);

      const response = await fetch(`${BASE_URL}/api/ai/transcribe`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) throw new Error(`Transcription error: ${response.status}`);

      const data = await response.json();
      const transcribedText = String(data.result || data.transcription || data.text || '').trim();
      
      if (!transcribedText) throw new Error('No transcription received');
      
  
      
      setCommand(transcribedText);
      setAiResponse(`Transcribed: "${transcribedText}". Fetching latest invoices...`);
      try {
        await fetchInvoices();
        setAiResponse(`Transcribed: "${transcribedText}". Invoices refreshed.`);
      } catch (err) {
        setError(String(err?.message || 'Failed to refresh invoices after transcribe'));
      }
    } catch (err) {
      setError(String(err?.message || 'Failed to transcribe'));
    } finally {
      setIsProcessing(false);
      setIsRecording(false);
    }
  };
  
  
  

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.filter-dropdown-container')) {
        setOpenFilter(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleScrollOrResize = () => {
      if (openFilter && filterButtonRefs.current?.[openFilter]) {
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

  const FilterDropdown = ({ column, label }) => {
    const allOptions = getUniqueValues(column);
    const filteredOptions = getFilteredOptions(column);
    const isOpen = openFilter === column;
    const selectedCount = (filters[column] || []).length;
    const visibleSelectedCount = filteredOptions.filter(opt => 
      (filters[column] || []).includes(opt)
    ).length;
    const allVisibleSelected = visibleSelectedCount === filteredOptions.length && filteredOptions.length > 0;

    return (
      <div className="filter-dropdown-container">
        <button 
          ref={el => filterButtonRefs.current[column] = el}
          className={`filter-button ${selectedCount > 0 ? 'filtered' : ''}`}
          onClick={() => toggleFilter(column)}
        >
          <span className="filter-icon">▼</span>
          {selectedCount > 0 && <span className="filter-count">{selectedCount}</span>}
        </button>
        {isOpen && (
          <div 
            className="filter-dropdown"
            style={{ top: `${dropdownPosition.top}px`, left: `${dropdownPosition.left}px` }}
          >
            <div className="filter-dropdown-header">
              <span>Filter by {label}</span>
            </div>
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
              >
                Select All
              </button>
              <button 
                className="filter-action-btn"
                onClick={() => handleClearAll(column)}
                disabled={selectedCount === 0}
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
                    <span className="filter-option-text">{String(option)}</span>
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

  return (
    <div className="sales-invoices-page">
      <div className="page-header">
        <h1>Sales Invoices</h1>
        <div className="button-group">
          {(isCreating || isInlineEditing) ? (
            <>
              <button 
                className="btn save-inline-btn" 
                onClick={handleSaveInline} 
                disabled={loading || !editFormData.customerName || !editFormData.itemName}
              >
                ✓ Save
              </button>
              <button 
                className="btn cancel-btn" 
                onClick={handleCancelEdit} 
                disabled={loading}
              >
                ✕ Cancel
              </button>
            </>
          ) : (
            <>
              <button className="btn create-btn" onClick={handleCreate} disabled={loading}>
                + Create
              </button>
              <button className="btn edit-btn" onClick={handleEdit} disabled={loading || selectedInvoices.length === 0}>
                ✎ Edit
              </button>
              <button className="btn delete-btn" onClick={handleDelete} disabled={loading || selectedInvoices.length === 0} title="Delete">
                <svg className="delete-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
              </button>
            </>
          )}
          <button className="btn ai-btn" onClick={handleAIClick} disabled={loading}>
            ✨ Try T-Gates A.I
          </button>
        </div>
      </div>

      {selectedInvoices.length > 0 && !isCreating && !isInlineEditing && (
        <div className="selection-banner">
          <span>{selectedInvoices.length} invoice(s) selected</span>
          <button className="clear-selection-btn" onClick={() => setSelectedInvoices([])}>
            Clear Selection
          </button>
        </div>
      )}

      {error && (
        <div className="error-banner">
          <strong>Error:</strong> {error}
          <button onClick={() => setError('')} className="close-error">×</button>
        </div>
      )}

      {loading && <div className="loading-overlay">Loading...</div>}
      
      <div className="table-container">
        <table className="invoices-table">
          <thead>
            <tr>
              <th style={{ width: '50px' }}>
                <input
                  type="checkbox"
                  checked={selectedInvoices.length === filteredInvoices.length && filteredInvoices.length > 0}
                  onChange={handleSelectAllInvoices}
                  disabled={isCreating || isInlineEditing}
                  className="select-checkbox"
                />
              </th>
              <th>
                <div className="th-content">
                  Invoice ID
                  <FilterDropdown column="invoiceId" label="Invoice ID" />
                </div>
              </th>
              <th>
                <div className="th-content">
                  Name
                  <FilterDropdown column="name" label="Name" />
                </div>
              </th>
              <th>
                <div className="th-content">
                  Items
                  <FilterDropdown column="items" label="Items" />
                </div>
              </th>
              <th>
                <div className="th-content">
                  Quantity
                  <FilterDropdown column="quantity" label="Quantity" />
                </div>
              </th>
              <th>
                <div className="th-content">
                  Price
                  <FilterDropdown column="price" label="Price" />
                </div>
              </th>
              <th>
                <div className="th-content">
                  Total
                  <FilterDropdown column="total" label="Total" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {(isCreating || isInlineEditing) && (
              <tr className="edit-row">
                <td></td>
                <td className="invoice-id">
                  {isCreating ? 'NEW' : selectedInvoice?.id}
                </td>
                <td>
                  <input
                    type="text"
                    value={editFormData.customerName}
                    onChange={(e) => setEditFormData({...editFormData, customerName: e.target.value})}
                    placeholder="Customer Name"
                    className="inline-input"
                    autoFocus
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={editFormData.itemName}
                    onChange={(e) => setEditFormData({...editFormData, itemName: e.target.value})}
                    placeholder="Item Name"
                    className="inline-input"
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={editFormData.quantity}
                    onChange={(e) => setEditFormData({...editFormData, quantity: parseInt(e.target.value) || 0})}
                    placeholder="Qty"
                    className="inline-input inline-input-number"
                    min="0"
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={editFormData.price}
                    onChange={(e) => setEditFormData({...editFormData, price: parseFloat(e.target.value) || 0})}
                    placeholder="Price"
                    className="inline-input inline-input-number"
                    min="0"
                    step="0.01"
                  />
                </td>
                <td className="total">
                  ${(editFormData.quantity * editFormData.price).toFixed(2)}
                </td>
              </tr>
            )}
            
            {filteredInvoices.length > 0 ? (
              filteredInvoices.map((invoice) => (
                <tr 
                  key={invoice.id} 
                  onClick={(e) => handleRowClick(invoice, e)}
                  className={`${selectedInvoices.some(inv => inv.id === invoice.id) ? 'selected-row' : ''} ${(isCreating || isInlineEditing) ? 'disabled-row' : ''}`}
                >
                  <td onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedInvoices.some(inv => inv.id === invoice.id)}
                      onChange={() => handleSelectInvoice(invoice)}
                      disabled={isCreating || isInlineEditing}
                      className="select-checkbox"
                    />
                  </td>
                  <td className="invoice-id">{invoice.id}</td>
                  <td>{invoice.name}</td>
                  <td>{invoice.items}</td>
                  <td>{invoice.quantity}</td>
                  <td>${Number(invoice.price).toFixed(2)}</td>
                  <td className="total">${Number(invoice.total).toFixed(2)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="no-data">
                  {loading ? 'Loading invoices...' : 'No invoices found'}
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="footer-row">
              <td></td>
              <td className="footer-lines">
                Lines: <strong>{totalLines}</strong>
              </td>
              <td colSpan="2" className="footer-label">Total:</td>
              <td className="footer-value">{totalQuantity}</td>
              <td></td>
              <td className="footer-total">${totalAmount.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {isAIPopupOpen && (
        <>
          <div className="popup-overlay" onClick={handleClosePopup}></div>
          <div className="ai-popup">
            <div className="popup-header">
              <h2>T-Gates A.I Assistant</h2>
              <button className="close-btn" onClick={handleClosePopup}>×</button>
            </div>
            <div className="popup-content">
              <p className="popup-description">Ask me anything about your sales invoices...</p>
              
              {error && (
                <div className="ai-error">
                  <strong>Error:</strong> {error}
                </div>
              )}
              
              {aiResponse && (
                <div className="ai-response">
                  <strong>Response:</strong> {aiResponse}
                </div>
              )}
              
              <form onSubmit={handleSubmitCommand} className="command-form">
                <div className="input-group">
                  <input
                    type="text"
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    placeholder="Type your command here..."
                    className="command-input"
                    disabled={isProcessing}
                    autoFocus
                  />
                  <button 
                    type="button" 
                    className={`voice-btn ${isRecording ? 'recording' : ''}`}
                    onClick={handleVoiceClick}
                    title={isRecording ? "Stop recording" : "Start recording"}
                    disabled={isProcessing && !isRecording}
                  >
                    {isRecording ? (
                      <svg className="stop-icon" viewBox="0 0 24 24" fill="currentColor">
                        <rect x="6" y="6" width="12" height="12" rx="2" />
                      </svg>
                    ) : (
                      <svg className="mic-icon" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                        <line x1="12" y1="19" x2="12" y2="23"></line>
                        <line x1="8" y1="23" x2="16" y2="23"></line>
                      </svg>
                    )}
                  </button>
                </div>
                <button type="submit" className="submit-btn" disabled={isProcessing || !command.trim()}>
                  {isProcessing ? 'Processing...' : 'Send'}
                </button>
              </form>
              
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default SalesInvoices;