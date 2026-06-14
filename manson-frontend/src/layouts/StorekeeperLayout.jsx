import React from 'react';
import Sidebar from '../components/storekeeper/common/Sidebar';
import Navbar from '../components/storekeeper/common/Navbar';

const StorekeeperLayout = ({ children }) => {
  return (
    <div className="flex h-screen bg-[#f6f8f7]">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-auto p-6 bg-[#f6f8f7]">
          {children}
        </main>
      </div>
    </div>
  );
};

export default StorekeeperLayout;