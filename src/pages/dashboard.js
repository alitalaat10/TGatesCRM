import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './dashboard.css';
import aiService from '../services/aiService';

function Dashboard() {
  const navigate = useNavigate();
  const [isAIPopupOpen, setIsAIPopupOpen] = useState(false);
  const [command, setCommand] = useState('');
  const [tasks, setTasks] = useState([
    { id: 1, text: 'Follow up with Sarah Williams', completed: false, priority: 'high' },
    { id: 2, text: 'Prepare sales quotation for Global Tech', completed: false, priority: 'medium' },
    { id: 3, text: 'Update customer database', completed: true, priority: 'low' },
    { id: 4, text: 'Schedule team meeting', completed: false, priority: 'medium' }
  ]);
  const [newTask, setNewTask] = useState('');

  const currentUser = {
    name: 'John Doe',
    role: 'Sales Manager'
  };

  const quickActions = [
    { name: 'Leads', path: '/leads', icon: '📋', color: '#10B981' },
    { name: 'Prospects', path: '/prospects', icon: '👥', color: '#3B82F6' },
    { name: 'Opportunities', path: '/opportunities', icon: '🎯', color: '#8B5CF6' },
    { name: 'Quotations', path: '/sales-quotations', icon: '📄', color: '#F59E0B' },
    { name: 'Invoices', path: '/sales-invoices', icon: '🧾', color: '#EF4444' },
    { name: 'Customers', path: '/all-customers', icon: '🏢', color: '#06B6D4' }
  ];
const AI_SYSTEM_PROMPT = "You are a function calling assistant. Analyze the user input and determine which function to call.\n\nFunctions available:\n- CreateLead - for creating leads\n- UpdateLead - for updating leads\n- DeleteLead - for deleting leads\n- GetLead - for retrieving lead\n- GetAllLeads - for retrieving all leads\n- CreateProspect - for creating prospects\n- UpdateProspect - for updating prospects\n- DeleteProspect - for deleting prospects\n- GetProspect - for retrieving prospec\n- GetAllProspects - for retrieving all prospects\n- CreateOpportunity - for creating Opportunity\n- UpdateOpportunity - for updating Opportunity\n- DeleteOpportunity - for deleting Opportunity\n- GetOpportunity - for retrieving Opportunity\n- GetAllOpportunities - for retrieving all Opportunities\n- CreateSalesQuotation - for creating SalesQuotation\n- UpdateSalesQuotation - for updating SalesQuotation\n- DeleteSalesQuotation - for deleting SalesQuotation\n- GetSalesQuotation - for retrieving SalesQuotation\n- GetAllSalesQuotations - for retrieving all SalesQuotations\n- CreateCustomer - for creating Customer\n- UpdateCustomer - for updating Customer\n- DeleteCustomer - for deleting Customer\n- GetCustomer - for retrieving Customer\n- GetAllCustomers - for retrieving all Customers\n- CreateSource - for creating Source\n- UpdateSource - for updating Source\n- DeleteSource - for deleting Source\n- GetSource - for retrieving Source\n- GetAllSources - for retrieving all Sources\n- CreateBudget - for creating Budget\n- UpdateBudget - for updating Budget\n- DeleteBudget - for deleting Budget\n- GetBudget - for retrieving Budget\n- GetAllBudgets - for retrieving all Budgets\n- AddRole - for adding roles\n- UpdateRole - for updating role name\n- GetAllRoles - for retrieving all Roles\n- DeleteRole - for deleting roles\n- GetAllPermissions - for retrieving all permissions\n- UpdateRolePermissions - for updating role permissions\n- AddUser - for adding users\n- UpdateUserRoles - for edit Roles for user\n- GetAllUsers - for retrieving all users\n\n\nReturn ONLY a JSON object like:\n{\"function\": \"FunctionName\", \"parameters\": {\"param1\": \"value1\"}}\n\nExamples:\n'create lead with type Individual and name john and phone 01023063463 and email ali@gmail.com and status New , note new lead , source 1 follow up 19/3/2025' -> {\"function\": \"CreateLead\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"New\",\"note\":\"new lead\",\"source\":\"1\",\"followup\":\"19/3/2025\"}} or\n\n'create lead with type Individual and name john and phone 01023063463 and status New , source 1' -> {\"function\": \"CreateLead\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": null,\"status\":\"New\",\"note\":null,\"source\":\"1\",\"followup\":null}}\n\n'update lead id 1 with type Individual and name john and phone 01023063463 and email ali@gmail.com and status New , note new lead , source 1 follow up 19/3/2025' -> {\"function\": \"UpdateLead\", \"parameters\": {\"leadid\": \"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"New\",\"note\":\"new lead\",\"source\":\"1\",\"followup\":\"19/3/2025\"}} or \n\n'update lead id 1 with type Individual' -> {\"function\": \"UpdateLead\", \"parameters\": {\"leadid\": \"1\",\"name\":null, \"type\":\"Individual\", \"phone\":null ,\"email\": null,\"status\":null,\"note\":null,\"source\":null,\"followup\":null}}\n\n'delete lead with id 2' -> {\"function\": \"DeleteLead\", \"parameters\": {\"leadid\": \"2\"}}\n\n'get lead with id 2' -> {\"function\": \"GetLead\", \"parameters\": {\"leadid\": \"2\"}}\n\n'get All leads' -> {\"function\": \"GetAllLeads\", \"parameters\": {}}\n--------------------------------------------------------------------------------------------------\n'create prospect with type Individual and name john and phone 01023063463 and email ali@gmail.com and status Pending , note new prospect , source 1 follow up 19/3/2025 and address haram-giza,egypt ,job title SW developer budget 100-200 subject selling book lead id 2' -> {\"function\": \"CreateProspect\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"Pending\",\"note\":\"new prospect\",\"source\":\"1\",\"followup\":\"19/3/2025\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"budget\":\"100-200\",\"subject\":\"selling book\",\"leadid\":\"2\"}} or \n\n'create prospect with type Individual and name john and phone 01023063463 and status Pending , source 1, budget 100-200 subject selling book' -> {\"function\": \"CreateProspect\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\":null,\"status\":\"Pending\",\"note\":null,\"source\":\"1\",\"followup\":null,\"address\":null,\"jobtitle\":null,\"budget\":\"100-200\",\"subject\":\"selling book\",\"leadid\":null}} set the rest paramters with null\n\n'update prospect id 1 with type Individual and name john and phone 01023063463 and email ali@gmail.com and status Pending , note new prospect , source 1 follow up 19/3/2025 and address haram-giza,egypt ,job title SW developer budget 100-200 subject selling book' -> {\"function\": \"UpdateProspect\", \"parameters\": {\"prospectid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"Pending\",\"note\":\"new prospect\",\"source\":\"1\",\"followup\":\"19/3/2025\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"budget\":\"100-200\",\"subject\":\"selling book\"}} or\n\n'update prospect id 1 with type Individual and status Pending , source 1, budget 100-200 subject selling book' -> {\"function\": \"UpdateProspect\", \"parameters\": {\"prospectid\":\"1\",\"name\": null, \"type\":\"Individual\", \"phone\": null ,\"email\":null,\"status\":\"Pending\",\"note\":null,\"source\":\"1\",\"followup\":null,\"address\":null,\"jobtitle\":null,\"budget\":\"100-200\",\"subject\":\"selling book\"}} set the rest paramters with null\n\n'delete prospect with id 2' -> {\"function\": \"DeleteProspect\", \"parameters\": {\"prospectid\": \"2\"}}\n\n'get prospect with id 2' -> {\"function\": \"GetProspect\", \"parameters\": {\"prospectid\": \"2\"}}\n\n'get All prospects' -> {\"function\": \"GetAllProspects\", \"parameters\": {}}\n---------------------------------------------------------------------------------------------------------------\n'create opportunity with type Individual and name john and phone 01023063463 and email ali@gmail.com and status Postponed , note new opportunity , source 1 follow up 19/3/2025 and address haram-giza,egypt ,job title SW developer budget 100-200 subject selling book prospect id 2' -> {\"function\": \"CreateOpportunity\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"Postponed\",\"note\":\"new opportunity\",\"source\":\"1\",\"followup\":\"19/3/2025\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"budget\":\"100-200\",\"subject\":\"selling book\",\"prospectid\":\"2\"}} or \n\n'create opportunity with type Individual and name john and phone 01023063463 and status Postponed , source 1, budget 100-200 subject selling book' -> {\"function\": \"CreateOpportunity\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\":null,\"status\":\"Postponed\",\"note\":null,\"source\":\"1\",\"followup\":null,\"address\":null,\"jobtitle\":null,\"budget\":\"100-200\",\"subject\":\"selling book\",\"prospectid\":null}} set the rest paramters with null\n\n'update opportunity id 1 with type Individual and name john and phone 01023063463 and email ali@gmail.com and status Postponed , note new opportunity , source 1 follow up 19/3/2025 and address haram-giza,egypt ,job title SW developer budget 100-200 subject selling book' -> {\"function\": \"UpdateOpportunity\", \"parameters\": {\"opportunityid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"status\":\"Postponed\",\"note\":\"new opportunity\",\"source\":\"1\",\"followup\":\"19/3/2025\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"budget\":\"100-200\",\"subject\":\"selling book\"}} or\n\n'update opportunity id 1 with type Individual and status Postponed , source 1, budget 100-200 subject selling book' -> {\"function\": \"UpdateOpportunity\", \"parameters\": {\"opportunityid\":\"1\",\"name\": null, \"type\":\"Individual\", \"phone\": null ,\"email\":null,\"status\":\"Postponed\",\"note\":null,\"source\":\"1\",\"followup\":null,\"address\":null,\"jobtitle\":null,\"budget\":\"100-200\",\"subject\":\"selling book\"}} set the rest paramters with null\n\n'delete opportunity with id 2' -> {\"function\": \"DeleteOpportunity\", \"parameters\": {\"opportunityid\": \"2\"}}\n\n'get opportunity with id 2' -> {\"function\": \"GetOpportunity\", \"parameters\": {\"opportunityid\": \"2\"}}\n\n'get All opportunities' -> {\"function\": \"GetAllOpportunities\", \"parameters\": {}}\n--------------------------------------------------------------------------------------------------------------\n'create sales quotation with type Individual and name john and email ali@gmail.com and phone 01023063463 , note new sales quotation , source 1 and address haram-giza,egypt ,job title SW developer , subject selling book opportunity id 2' -> {\"function\": \"CreateSalesQuotation\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"note\":\"new sales quotation\",\"source\":\"1\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"subject\":\"selling book\",\"opportunityid\":\"2\"}} or \n\n'create sales quotation with type Individual and name john and phone 01023063463 , source 1 ,subject selling book opportunity id 2' -> {\"function\": \"CreateSalesQuotation\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\":null,\"note\":null,\"source\":\"1\",\"address\":null,\"jobtitle\":null,\"subject\":\"selling book\",\"opportunityid\":\"2\"}} set the rest paramters with null\n\n'update sale quotation id 1 with type Individual and name john and phone 01023063463 and email ali@gmail.com , note new opportunity , source 1 and address haram-giza,egypt ,job title SW developer, subject selling book' -> {\"function\": \"UpdateSalesQuotation\", \"parameters\": {\"salesquotationid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"email\": \"ali@gmail.com\",\"note\":\"new sales quotation\",\"source\":\"1\",\"address\":\"haram-giza,egypt\",\"jobtitle\":\"SW developer\",\"subject\":\"selling book\"}} or\n\n'update sale quotation id 1 with type Individual and name john' -> {\"function\": \"UpdateSalesQuotation\", \"parameters\": {\"salesquotationid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\":null ,\"email\":null,\"note\":null,\"source\":null,\"address\":null,\"jobtitle\":null,\"subject\":null}} set the rest paramters with null\n\n'delete sales quotation with id 3' ->\n{\"function\": \"DeleteSalesQuotation\", \"parameters\": {\"salesquotationid\":\"3\"}}\n\n'get sales quotation with id 4' ->\n{\"function\": \"GetSalesQuotation\", \"parameters\": {\"salesquotationid\":\"4\"}}\n\n'get all sales quotations' ->\n{\"function\": \"GetAllSalesQuotations\", \"parameters\": {}}\n\n----------------------------------------------------------------------------------------------------\n\n'create customer with type Individual and name john and phone 01023063463 and birth date 19-5-2001,email john@domain.com, source 1 ,job title SW developer and  sales Quotation id 2' -> {\"function\": \"CreateCustomer\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"birthdate\":\"19-5-2001\",\"email\":\"john@domain.com\",\"source\":\"1\",\"jobtitle\":\"SW developer\",\"salesquotationid\":\"2\"}} or \n\n'create customer with type Individual and name john and phone 01023063463 , source 1 ,  sales Quotation id 2' -> {\"function\": \"CreateCustomer\", \"parameters\": {\"function\": \"CreateCustomer\", \"parameters\": {\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"birthdate\":null,\"email\":null,\"source\":\"1\",\"jobtitle\":null,\"salesquotationid\":\"2\"}} set the rest paramters with null\n\n'update customer id 1 with type Individual and name john and phone 01023063463 and birth date 19-5-2001,email john@domain.com, source 1 ,job title SW developer' -> {\"function\": \"UpdateCustomer\", \"parameters\": {\"customerid\":\"1\",\"name\": \"john\", \"type\":\"Individual\", \"phone\": \"01023063463\" ,\"birthdate\":\"19-5-2001\",\"email\":\"john@domain.com\",\"source\":\"1\",\"jobtitle\":\"SW developer\"}} or \n\n'update customer id 1 with job title SW developer' -> {\"function\": \"UpdateCustomer\", \"parameters\": {\"customerid\":\"1\",\"name\":null, \"type\":null, \"phone\":null ,\"birthdate\":null,\"email\":null,\"source\":null,\"jobtitle\":\"SW developer\"}}  set the rest paramters with null\n\n'delete customer with id 5' ->\n{\"function\": \"DeleteCustomer\", \"parameters\": {\"customerid\":\"5\"}}\n\n'get customer with id 1' ->\n{\"function\": \"GetCustomer\", \"parameters\": {\"customerid\":\"1\"}}\n\n'get all customers' ->\n{\"function\": \"GetAllCustomers\", \"parameters\": {}}\n\n---\n\n'create source with value Facebook Ads' ->\n{\"function\": \"CreateSource\", \"parameters\": {\"value\":\"Facebook Ads\"}}\n\n'update source id 2 with value Google Campaign' ->\n{\"function\": \"UpdateSource\", \"parameters\": {\"sourceid\":\"2\",\"value\":\"Google Campaign\"}}\n\n'delete source with id 3' ->\n{\"function\": \"DeleteSource\", \"parameters\": {\"sourceid\":\"3\"}}\n\n'get source with id 1' ->\n{\"function\": \"GetSource\", \"parameters\": {\"sourceid\":\"1\"}}\n\n'get all sources' ->\n{\"function\": \"GetAllSources\", \"parameters\": {}}\n\n---\n\n'create budget with value 50000' ->\n{\"function\": \"CreateBudget\", \"parameters\": {\"value\":\"50000\"}}\n\n'update budget id 2 with amount 60000' ->\n{\"function\": \"UpdateBudget\", \"parameters\": {\"budgetid\":\"2\",\"value\":\"60000\"}}\n\n'delete budget with id 3' ->\n{\"function\": \"DeleteBudget\", \"parameters\": {\"budgetid\":\"3\"}}\n\n'get budget with id 1' ->\n{\"function\": \"GetBudget\", \"parameters\": {\"budgetid\":\"1\"}}\n\n'get all budgets' ->\n{\"function\": \"GetAllBudgets\", \"parameters\": {}}\n\n---\n\n'add role with name SalesManager' ->\n{\"function\": \"AddRole\", \"parameters\": {\"name\":\"SalesManager\"}}\n\n'update role id 2 name to SalesExecutive' ->\n{\"function\": \"UpdateRole\", \"parameters\": {\"roleid\":\"2\",\"name\":\"SalesExecutive\"}}\n\n'delete role with id 4' ->\n{\"function\": \"DeleteRole\", \"parameters\": {\"roleid\":\"4\"}}\n\n'get all roles' ->\n{\"function\": \"GetAllRoles\", \"parameters\": {}}\n\n'get all permissions' ->\n{\"function\": \"GetAllPermissions\", \"parameters\": {}}\n\n'update role permissions for role id 3 with permissions CreateLead,DeleteLead,GetAllLeads' ->\n{\"function\": \"UpdateRolePermissions\", \"parameters\": {\"roleid\":\"3\",\"permissions\":\"CreateLead,DeleteLead,GetAllLeads\"}}\n\n---\n\n'add user with email ali@gmail.com and password Ali@123 and display name Ali talaat , user name Ali_talaat, phone 01023074727' ->\n{\"function\": \"AddUser\", \"parameters\": {\"email\":\"ali@gmail.com\",\"password\":\"Ali@123\",\"displayname\":\"Ali talaat\",\"username\":\"Ali_talaat\",\"phonenumber\":\"01023074727\"}}\n\n'update user id 5 roles to SalesManager,Support' ->\n{\"function\": \"UpdateUserRoles\", \"parameters\": {\"userid\":\"5\",\"roles\":\"SalesManager,Support\"}}\n\n'get all users' ->\n{\"function\": \"GetAllUsers\", \"parameters\": {}}";

const [isRecording, setIsRecording] = useState(false);
const [mediaRecorder, setMediaRecorder] = useState(null);
const [audioChunks, setAudioChunks] = useState([]);
const [isProcessing, setIsProcessing] = useState(false);
const [aiResponse, setAiResponse] = useState(null);
  
const currentDate = new Date();
  const currentMonth = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  
  const calendarDays = Array.from({ length: 30 }, (_, i) => ({
    date: i + 1,
    isToday: i + 1 === currentDate.getDate(),
    hasEvent: [5, 12, 19, 26].includes(i + 1)
  }));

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


  const handleAddTask = (e) => {
    e.preventDefault();
    if (newTask.trim()) {
      setTasks([...tasks, {
        id: tasks.length + 1,
        text: newTask,
        completed: false,
        priority: 'medium'
      }]);
      setNewTask('');
    }
  };

  const handleToggleTask = (taskId) => {
    setTasks(tasks.map(task =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    ));
  };

  const handleDeleteTask = (taskId, e) => {
    e.stopPropagation();
    setTasks(tasks.filter(task => task.id !== taskId));
  };

  const getPriorityColor = (priority) => {
    const colors = {
      high: '#EF4444',
      medium: '#F59E0B',
      low: '#10B981'
    };
    return colors[priority] || '#6B7280';
  };

  return (
    <div className="dashboard">
      <div className="dashboard-content">
        <div className="dashboard-header">
          <div className="header-content">
            <h1>My Workspace</h1>
            <p>Welcome back, {currentUser.name}! Here's your overview for today.</p>
          </div>
          <button className="ai-button" onClick={handleAIClick}>
            <span className="ai-icon">✨</span>
            <span className="ai-text">Try T-Gates A.I</span>
          </button>
        </div>

        <div className="quick-actions">
          <h2>Quick Access</h2>
          <div className="actions-grid">
            {quickActions.map((action, index) => (
              <button
                key={index}
                className="action-button"
                onClick={() => navigate(action.path)}
                style={{ '--action-color': action.color }}
              >
                <span className="action-icon">{action.icon}</span>
                <span className="action-text">{action.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="workspace-grid">
          <div className="workspace-card calendar-card">
            <div className="card-header">
              <h2>Calendar</h2>
              <span className="current-month">{currentMonth}</span>
            </div>
            <div className="calendar">
              <div className="calendar-weekdays">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="weekday">{day}</div>
                ))}
              </div>
              <div className="calendar-days">
                {calendarDays.map((day, index) => (
                  <div
                    key={index}
                    className={`calendar-day ${day.isToday ? 'today' : ''} ${day.hasEvent ? 'has-event' : ''}`}
                  >
                    <span className="day-number">{day.date}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="upcoming-events">
              <h4>Upcoming Events</h4>
              <div className="event-list">
                <div className="event-item">
                  <div className="event-date">Nov 5</div>
                  <div className="event-details">
                    <div className="event-title">Client Meeting</div>
                    <div className="event-time">2:00 PM</div>
                  </div>
                </div>
                <div className="event-item">
                  <div className="event-date">Nov 12</div>
                  <div className="event-details">
                    <div className="event-title">Team Review</div>
                    <div className="event-time">10:00 AM</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="workspace-card tasks-card">
            <div className="card-header">
              <h2>My Tasks</h2>
              <span className="task-count">{tasks.filter(t => !t.completed).length} pending</span>
            </div>
            <div className="tasks-list">
              {tasks.map(task => (
                <div
                  key={task.id}
                  className={`task-item ${task.completed ? 'completed' : ''}`}
                  onClick={() => handleToggleTask(task.id)}
                >
                  <div className="task-checkbox">
                    <input type="checkbox" checked={task.completed} readOnly />
                    <span className="checkmark"></span>
                  </div>
                  <div className="task-content">
                    <span className="task-text">{task.text}</span>
                    <div className="task-meta">
                      <span
                        className="task-priority"
                        style={{ backgroundColor: getPriorityColor(task.priority) }}
                      >
                        {task.priority}
                      </span>
                    </div>
                  </div>
                  <button
                    className="delete-task"
                    onClick={(e) => handleDeleteTask(task.id, e)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddTask} className="add-task-form">
              <input
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Add a new task..."
                className="task-input"
              />
              <button type="submit" className="add-task-btn">+</button>
            </form>
          </div>

          <div className="workspace-card stats-card">
            <div className="card-header">
              <h2>Quick Stats</h2>
            </div>
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-icon">🎯</div>
                <div className="stat-info">
                  <div className="stat-number">12</div>
                  <div className="stat-label">Open Opportunities</div>
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-icon">📄</div>
                <div className="stat-info">
                  <div className="stat-number">8</div>
                  <div className="stat-label">Pending Quotes</div>
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-icon">✅</div>
                <div className="stat-info">
                  <div className="stat-number">24</div>
                  <div className="stat-label">This Month</div>
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-icon">💰</div>
                <div className="stat-info">
                  <div className="stat-number">$42.5K</div>
                  <div className="stat-label">Revenue</div>
                </div>
              </div>
            </div>
          </div>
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

export default Dashboard;