import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.js';
import Header from './Header.js';
import './Layout.css'; // We'll create this CSS file for styling

const AppLayout = () => {
  return (
    <div className="wrapper d-flex align-items-stretch">
      <Sidebar />
      <div id="content" className="p-4 p-md-5 pt-5">
        <Header />
        <main className="mt-4">
          {/* The specific page component will be rendered here */}
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;