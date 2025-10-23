import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './header.css';

function Header({ toggleSidebar }) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  const handleLogoClick = () => {
    navigate('/dashboard');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const displayName = user?.name || user?.email || 'User';
  const userEmail = user?.email || 'user@example.com';
  const userInitial = displayName.charAt(0).toUpperCase();

  return (
    <header className="header">
      <div className="header-left">
        <button className="sidebar-toggle" onClick={toggleSidebar}>
          ☰
        </button>
        <div className="logo" onClick={handleLogoClick}>
          <img src="/logo.png" alt="Logo" className="header-logo" />
        </div>
      </div>

      <div className="header-right">
        <span className="username">{displayName}</span>
        <div className="profile-container">
          <div className="profile-icon" onClick={toggleDropdown}>
            {userInitial}
          </div>

          {isDropdownOpen && (
            <>
              <div className="dropdown-overlay" onClick={toggleDropdown}></div>
              <div className="profile-dropdown">
                <div className="dropdown-header">
                  <div className="dropdown-avatar">
                    {userInitial}
                  </div>
                  <div className="dropdown-user-info">
                    <p className="dropdown-username">{displayName}</p>
                    <p className="dropdown-email">{userEmail}</p>
                  </div>
                </div>
                <div className="dropdown-divider"></div>
                <button className="dropdown-item" onClick={handleLogout}>
                  <svg className="dropdown-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                  </svg>
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;