import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Sidebar.css';

function Sidebar({ isOpen, onClose }) {
  const [isCRMOpen, setIsCRMOpen] = useState(false);
  const [isRelationshipsOpen, setIsRelationshipsOpen] = useState(false);
  const [isLeadsOpen, setIsLeadsOpen] = useState(false);
  const [isSalesOpen, setIsSalesOpen] = useState(false);
  const [isCustomersOpen, setIsCustomersOpen] = useState(false);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [isSecurityOpen, setIsSecurityOpen] = useState(false);
  const location = useLocation();

  const toggleCRM = () => setIsCRMOpen(!isCRMOpen);
  const toggleRelationships = () => setIsRelationshipsOpen(!isRelationshipsOpen);
  const toggleLeads = () => setIsLeadsOpen(!isLeadsOpen);
  const toggleSales = () => setIsSalesOpen(!isSalesOpen);
  const toggleCustomers = () => setIsCustomersOpen(!isCustomersOpen);
  const toggleSetup = () => setIsSetupOpen(!isSetupOpen);
  const toggleSecurity = () => setIsSecurityOpen(!isSecurityOpen);

  const handleLinkClick = () => {
    if (window.innerWidth <= 768) {
      onClose();
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <div className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-content">
          <h3>Menu</h3>
          <ul>
            {/* Dashboard - Standalone */}
            <li className={isActive('/dashboard') ? 'active' : ''}>
              <Link to="/dashboard" onClick={handleLinkClick}>Dashboard</Link>
            </li>

            {/* CRM Section */}
            <li onClick={toggleCRM} className="menu-item-with-submenu">
              <span>CRM</span>
              <span className={`arrow ${isCRMOpen ? 'open' : ''}`}>▼</span>
            </li>
            {isCRMOpen && (
              <ul className="submenu">
                {/* Relationships */}
                <li onClick={toggleRelationships} className="menu-item-with-submenu submenu-item">
                  <span>Relationships</span>
                  <span className={`arrow ${isRelationshipsOpen ? 'open' : ''}`}>▼</span>
                </li>
                {isRelationshipsOpen && (
                  <ul className="submenu submenu-nested">
                    {/* Leads with nested submenu */}
                    <li onClick={toggleLeads} className="menu-item-with-submenu submenu-item">
                      <span>Leads</span>
                      <span className={`arrow ${isLeadsOpen ? 'open' : ''}`}>▼</span>
                    </li>
                    {isLeadsOpen && (
                      <ul className="submenu submenu-nested-deeper">
                        <li className={isActive('/leads') ? 'active' : ''}>
                          <Link to="/leads" onClick={handleLinkClick}>Leads</Link>
                        </li>
                        <li className={isActive('/qualified-leads') ? 'active' : ''}>
                          <Link to="/qualified-leads" onClick={handleLinkClick}>Qualified Leads</Link>
                        </li>
                        <li className={isActive('/disqualified-leads') ? 'active' : ''}>
                          <Link to="/disqualified-leads" onClick={handleLinkClick}>Disqualified Leads</Link>
                        </li>
                        <li className={isActive('/deleted-leads') ? 'active' : ''}>
                          <Link to="/deleted-leads" onClick={handleLinkClick}>Deleted Leads</Link>
                        </li>
                      </ul>
                    )}
                    <li className={isActive('/prospects') ? 'active' : ''}>
                      <Link to="/prospects" onClick={handleLinkClick}>Prospects</Link>
                    </li>
                    <li className={isActive('/opportunities') ? 'active' : ''}>
                      <Link to="/opportunities" onClick={handleLinkClick}>Opportunities</Link>
                    </li>
                  </ul>
                )}

                {/* Sales */}
                <li onClick={toggleSales} className="menu-item-with-submenu submenu-item">
                  <span>Sales</span>
                  <span className={`arrow ${isSalesOpen ? 'open' : ''}`}>▼</span>
                </li>
                {isSalesOpen && (
                  <ul className="submenu submenu-nested">
                    <li className={isActive('/sales-quotation') ? 'active' : ''}>
                      <Link to="/sales-quotations" onClick={handleLinkClick}>Sales Quotations</Link>
                    </li>
                    <li className={isActive('/sales-invoices') ? 'active' : ''}>
                      <Link to="/sales-invoices" onClick={handleLinkClick}>Sales Invoices</Link>
                    </li>
                  </ul>
                )}

                {/* Customers */}
                <li onClick={toggleCustomers} className="menu-item-with-submenu submenu-item">
                  <span>Customers</span>
                  <span className={`arrow ${isCustomersOpen ? 'open' : ''}`}>▼</span>
                </li>
                {isCustomersOpen && (
                  <ul className="submenu submenu-nested">
                    <li className={isActive('/all-customers') ? 'active' : ''}>
                      <Link to="/all-customers" onClick={handleLinkClick}>All Customers</Link>
                    </li>
                  </ul>
                )}

                {/* Setup */}
                <li onClick={toggleSetup} className="menu-item-with-submenu submenu-item">
                  <span>Setup</span>
                  <span className={`arrow ${isSetupOpen ? 'open' : ''}`}>▼</span>
                </li>
                {isSetupOpen && (
                  <ul className="submenu submenu-nested">
                    <li className={isActive('/sources') ? 'active' : ''}>
                      <Link to="/sources" onClick={handleLinkClick}>Sources</Link>
                    </li>
                    <li className={isActive('/budget-ranges') ? 'active' : ''}>
                      <Link to="/budget-ranges" onClick={handleLinkClick}>Budget Ranges</Link>
                    </li>
                  </ul>
                )}
              </ul>
            )}

            {/* Human Resources - Dimmed */}
            <li className="menu-item-with-submenu menu-item-dimmed">
              <span>Human Resources</span>
              <span className="arrow">▼</span>
            </li>

            {/* Payroll - Dimmed */}
            <li className="menu-item-with-submenu menu-item-dimmed">
              <span>Payroll</span>
              <span className="arrow">▼</span>
            </li>

            {/* Security */}
            <li onClick={toggleSecurity} className="menu-item-with-submenu">
              <span>Security</span>
              <span className={`arrow ${isSecurityOpen ? 'open' : ''}`}>▼</span>
            </li>
            {isSecurityOpen && (
              <ul className="submenu">
                <li className={isActive('/users') ? 'active' : ''}>
                  <Link to="/users" onClick={handleLinkClick}>Users</Link>
                </li>
                <li className={isActive('/roles') ? 'active' : ''}>
                  <Link to="/roles" onClick={handleLinkClick}>Roles and Permissions</Link>
                </li>
              </ul>
            )}
          </ul>
        </div>
      </div>

      {/* Overlay */}
      {isOpen && (
        <div className="overlay" onClick={onClose}></div>
      )}
    </>
  );
}

export default Sidebar;
