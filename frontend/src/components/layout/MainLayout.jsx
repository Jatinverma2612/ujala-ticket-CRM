import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopHeader from './TopHeader';

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  return (
    <div className="flex min-h-screen bg-[#f2f2f2]">
      <Sidebar sidebarOpen={sidebarOpen} toggleSidebar={toggleSidebar} />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          sidebarOpen ? 'lg:ml-68' : 'lg:ml-16'
        }`}
      >
        <TopHeader toggleSidebar={toggleSidebar} />

        <main className="flex-1 p-4 sm:p-6 max-w-400 w-full mx-auto">
          <Outlet />
        </main>

        <footer className="px-6 py-3 text-xs text-gray-400 border-t border-gray-200/70 bg-white/60 flex items-center justify-between">
          <span>Ujala Care CRM — In-House Service Platform</span>
          <span>Ujala Pump Company</span>
        </footer>
      </div>
    </div>
  );
}
