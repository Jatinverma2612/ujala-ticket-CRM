import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  UserCircle,
  Database,
  Layers,
  AlertCircle,
  CheckCircle2,
  Wrench,
  Users,
  Store,
  Building2,
  History,
  LogOut,
  Menu,
} from 'lucide-react';
import { ROLE_LABELS, useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  {
    title: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    permission: 'dashboard:view',
  },
  {
    title: 'Complaint List',
    path: '/complaints',
    icon: FileText,
    permission: 'complaints:view',
  },
  {
    title: 'View Customers',
    path: '/customers',
    icon: UserCircle,
    permission: 'customers:view',
  },
  {
    title: 'Management',
    isSection: true,
    icon: Database,
    children: [
      {
        title: 'Categories',
        path: '/management/categories',
        icon: Layers,
        permission: 'management:view',
      },
      {
        title: 'Status Logs',
        path: '/management/status-logs',
        icon: History,
        permission: 'status_logs:view',
      },
      {
        title: 'Reasons',
        path: '/management/reasons',
        icon: AlertCircle,
        permission: 'management:view',
      },
      {
        title: 'Solutions',
        path: '/management/solutions',
        icon: CheckCircle2,
        permission: 'management:view',
      },
    ],
  },
  {
    title: 'Technicians',
    path: '/technicians',
    icon: Wrench,
    permission: 'management:view',
    dividerBefore: true,
  },
  {
    title: 'Users',
    path: '/users',
    icon: Users,
    permission: 'users:manage',
  },
  {
    title: 'Purchase Places',
    path: '/purchase-places',
    icon: Store,
    permission: 'management:view',
  },
  {
    title: 'Service Station',
    path: '/service-stations',
    icon: Building2,
    permission: 'management:view',
  },
];

export default function Sidebar({ sidebarOpen, toggleSidebar }) {
  const location = useLocation();
  const { user, hasPermission, logout } = useAuth();

  const isActive = (path) =>
    path === '/complaints'
      ? location.pathname.startsWith('/complaints')
      : location.pathname === path;

  const visibleItems = NAV_ITEMS.map((item) => {
    if (item.children) {
      const visibleChildren = item.children.filter((child) =>
        hasPermission(child.permission)
      );
      return visibleChildren.length > 0
        ? { ...item, children: visibleChildren }
        : null;
    }
    return hasPermission(item.permission) ? item : null;
  }).filter(Boolean);

  const roleTitle = ROLE_LABELS[user?.role] || 'Staff';

  const renderLinkRow = (item, nested = false) => {
    const Icon = item.icon;
    const active = isActive(item.path);
    return (
      <Link
        to={item.path}
        className={`flex items-center py-1 px-2.5 rounded-xl transition-all duration-200 ${
          nested ? 'pl-4' : ''
        } ${active ? 'bg-white sidebar-pill' : 'hover:bg-white/10'}`}
      >
        <div
          className={`p-1.5 rounded-full flex items-center justify-center transition-colors duration-200 flex-shrink-0 ${
            active ? 'bg-[var(--primary-purple)]' : 'bg-white/10'
          }`}
        >
          <Icon className="w-4 h-4 text-white" />
        </div>
        <span
          className={`ml-3 text-[15px] font-semibold flex-1 ${
            active ? 'text-[var(--sidebar-bg)]' : 'text-white/95'
          }`}
        >
          {item.title}
        </span>
      </Link>
    );
  };

  return (
    <>
      <aside
        className={`fixed top-0 left-0 z-50 h-full transition-all duration-300 ease-in-out text-white ${
          sidebarOpen ? 'w-68' : 'w-16'
        }`}
        aria-label="Sidebar"
      >
        <div
          className="h-full flex flex-col px-3.5 pb-3 overflow-y-auto scrollbar-hide"
          style={{ background: 'var(--sidebar-bg)' }}
        >
          {/* Sidebar Header */}
          <div
            className={`flex items-center h-16 flex-shrink-0 ${
              sidebarOpen ? 'justify-between px-1.5' : 'justify-center'
            }`}
          >
            {sidebarOpen && (
              <Link to="/" className="flex items-center space-x-3">
                <img
                  src="/Ujala_template_logo.png"
                  alt="Ujala Logo"
                  className="w-9 h-9 object-contain"
                />
                <div>
                  <div className="text-sm font-extrabold leading-tight">
                    {roleTitle}
                  </div>
                  <div className="text-xs text-white/80 -mt-0.5">Dashboard</div>
                </div>
              </Link>
            )}
            <button
              onClick={toggleSidebar}
              type="button"
              className="p-2 text-white rounded-xl hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200 cursor-pointer"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          {sidebarOpen ? (
            <ul className="mt-1 space-y-1">
              {visibleItems.map((item) => {
                if (item.isSection && item.children) {
                  const SectionIcon = item.icon;
                  return (
                    <li key={item.title} className="pt-2 mt-2 border-t border-white/20">
                      <div className="flex items-center gap-3 px-2.5 py-1.5 text-white/85">
                        <SectionIcon className="w-4 h-4 text-white/80 flex-shrink-0" />
                        <span className="text-[15px] font-bold tracking-wide">
                          {item.title}
                        </span>
                      </div>
                      <ul className="mt-1 space-y-1">
                        {item.children.map((child) => (
                          <li key={child.path}>{renderLinkRow(child, true)}</li>
                        ))}
                      </ul>
                    </li>
                  );
                }

                return (
                  <li
                    key={item.path}
                    className={
                      item.dividerBefore
                        ? 'pt-2 mt-2 border-t border-white/20'
                        : ''
                    }
                  >
                    {renderLinkRow(item, false)}
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="mt-3 flex flex-col items-center space-y-2">
              {visibleItems.flatMap((item) =>
                item.children ? item.children : [item]
              ).map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <li key={item.path}>
                    <Link to={item.path} title={item.title} className="block">
                      <div
                        className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors ${
                          active
                            ? 'bg-white sidebar-pill'
                            : 'bg-white/10 hover:bg-white/20'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 ${
                            active
                              ? 'text-[var(--sidebar-bg)]'
                              : 'text-white/90'
                          }`}
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Sidebar Footer Logout */}
          <div className="mt-2 pt-1">
            {sidebarOpen ? (
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center py-1.5 px-2.5 rounded-xl text-white/95 hover:bg-white/10 transition-colors font-semibold text-[15px] cursor-pointer"
              >
                <div className="p-1.5 rounded-full bg-white/10 flex-shrink-0">
                  <LogOut className="w-4 h-4 text-white/90" />
                </div>
                <span className="ml-3">Logout</span>
              </button>
            ) : (
              <div className="flex justify-center">
                <button
                  type="button"
                  title="Logout"
                  onClick={logout}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-white/90" />
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          onClick={toggleSidebar}
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
        />
      )}
    </>
  );
}
