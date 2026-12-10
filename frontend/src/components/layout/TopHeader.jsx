import { useState, useRef, useEffect } from 'react';
import {
  Menu,
  ChevronDown,
  KeyRound,
  LogOut,
  UserCircle2,
} from 'lucide-react';
import { ROLE_LABELS, useAuth } from '../../context/AuthContext';
import ChangePasswordModal from './ChangePasswordModal';

export default function TopHeader({ toggleSidebar }) {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200 px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleSidebar}
            className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 cursor-pointer"
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
            <span className="font-semibold text-gray-800">Ujala Care CRM</span>
            <span>•</span>
            <span>Customer Support &amp; Field Service</span>
            {user?.serviceStation?.name && (
              <>
                <span>•</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-50 text-[#5b189b] font-semibold">
                  {user.serviceStation.name} [{user.serviceStation.code}]
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Profile Menu matching Saniiro "Hey, Admin" */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-purple-100 text-[#5b189b] flex items-center justify-center">
                <UserCircle2 className="w-5 h-5" />
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-bold text-gray-900 leading-tight">
                  Hey, {user?.name || 'User'}
                </div>
                <div className="text-[11px] text-gray-500 leading-tight">
                  {ROLE_LABELS[user?.role] || 'Staff'}
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-40">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    setShowChangePassword(true);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-gray-500" />
                  <span>Change Password</span>
                </button>
                <div className="my-1 border-t border-gray-100" />
                <button
                  type="button"
                  onClick={logout}
                  className="w-full px-4 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <ChangePasswordModal
        isOpen={showChangePassword}
        onClose={() => setShowChangePassword(false)}
      />
    </>
  );
}
