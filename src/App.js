import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Header from './components/header';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/dashboard';
import Leads from './pages/leads';
import QualifiedLeads from './pages/qualifiedLeads';
import DisqualifiedLeads from './pages/disqualifiedLeads';
import DeletedLeads from './pages/deletedLeads';
import Prospects from './pages/prospects';
import Opportunities from './pages/opportunities';
import SalesQuotations from './pages/salesQuotation';
import Customers from './pages/customers';
import Sources from './pages/sources';
import BudgetRanges from './pages/budgetRanges';
import Users from './pages/users';
import Roles from './pages/roles';
import SalesInvoices from './pages/salesInvoices';
import './App.css';

function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div className="App">
      <Header toggleSidebar={toggleSidebar} />
      <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      <main className="main-content">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/leads" element={<Leads />} />
          <Route path="/qualified-leads" element={<QualifiedLeads />} />
          <Route path="/disqualified-leads" element={<DisqualifiedLeads />} />
          <Route path="/deleted-leads" element={<DeletedLeads />} />
          <Route path="/prospects" element={<Prospects />} />
          <Route path="/opportunities" element={<Opportunities />} />
          <Route path="/sales-quotations" element={<SalesQuotations />} />
          <Route path="/sales-invoices" element={<SalesInvoices />} />
          <Route path="/all-customers" element={<Customers />} />
          <Route path="/sources" element={<Sources />} />
          <Route path="/budget-ranges" element={<BudgetRanges />} />
          <Route path="/users" element={<Users />} />
          <Route path="/roles" element={<Roles />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;