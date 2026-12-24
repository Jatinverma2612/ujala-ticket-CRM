import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Shield,
  Users,
  Headset,
  Wrench,
  ArrowLeft,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { ROLES, useAuth } from '../../context/AuthContext';

const USER_TYPES = [
  {
    id: ROLES.SUPER_ADMIN,
    title: 'Admin',
    description: 'Full system access',
    icon: Shield,
    bg: '#7C3AED',
  },
  {
    id: ROLES.STATION_LEAD,
    title: 'Station Lead',
    description: 'Service station operations',
    icon: Users,
    bg: '#0EA5E9',
  },
  {
    id: ROLES.TELECALLER,
    title: 'Telecaller',
    description: 'Log & track complaints',
    icon: Headset,
    bg: '#10B981',
  },
  {
    id: ROLES.TECHNICIAN,
    title: 'Field Technician',
    description: 'Update assigned jobs',
    icon: Wrench,
    bg: '#F59E0B',
  },
];

export default function Login() {
  const [availableRoles, setAvailableRoles] = useState([ROLES.SUPER_ADMIN]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    axiosClient
      .get('/auth/roles')
      .then((res) => {
        const serverRoles = res.data?.roles;
        if (active && Array.isArray(serverRoles) && serverRoles.length > 0) {
          setAvailableRoles(serverRoles);
        }
      })
      .catch(() => {
        // Default safely to Admin if roles endpoint is temporarily unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleUserTypes = USER_TYPES.filter((type) =>
    availableRoles.includes(type.id)
  );

  const handleSelectRole = (type) => {
    setSelectedRole(type);
    setUsername('');
    setPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRole) {
      toast.error('Please select a role to continue');
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({
        username,
        password,
        role: selectedRole.id,
      });
      toast.success('Signed in successfully');
      if (loggedInUser.role === ROLES.TECHNICIAN) {
        navigate('/complaints', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || error.message || 'Sign in failed'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex md:flex-row flex-col min-h-screen bg-gray-50">
      {/* Left Brand Panel matching ujala-management-system */}
      <div className="hidden md:flex w-1/2 bg-gradient-to-br from-[#5b189b] to-[#5b189b] text-white items-center justify-center p-12">
        <div className="text-center">
          <img
            src="/Ujala_template_logo.png"
            alt="Ujala Logo"
            className="w-70 h-70 mx-auto object-contain"
          />
          <h1 className="text-2xl md:text-3xl font-bold mb-2">
            Ujala Care CRM
          </h1>
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 md:p-12 overflow-y-auto">
        <div className="w-full max-w-xl py-6">
          {/* Mobile Brand Header */}
          <div className="flex items-center justify-center gap-3 mb-8 md:hidden">
            <img
              src="/Ujala_template_logo.png"
              alt="Ujala Logo"
              className="w-12 h-12 object-contain"
            />
            <div>
              <h1 className="text-xl font-bold text-[#5b189b]">
                Ujala Care CRM
              </h1>
              <p className="text-xs text-gray-500">Service &amp; Ticketing</p>
            </div>
          </div>

          {!selectedRole ? (
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2 text-center md:text-left">
                Welcome Back!
              </h2>
              <p className="text-gray-600 mb-6 text-center md:text-left">
                Please select your user type to continue.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {visibleUserTypes.map((type) => {
                  const Icon = type.icon;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => handleSelectRole(type)}
                      className="rounded-xl shadow-card p-4 text-white transition-transform hover:scale-[1.02] text-left flex items-center gap-3.5 cursor-pointer"
                      style={{ background: type.bg }}
                    >
                      <div className="bg-white p-2.5 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                        <Icon className="w-5 h-5" style={{ color: type.bg }} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold leading-tight">
                          {type.title}
                        </h3>
                        <p className="text-xs text-white/80 mt-0.5 leading-snug truncate">
                          {type.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center mb-6">
                <button
                  type="button"
                  onClick={() => setSelectedRole(null)}
                  className="flex items-center justify-center w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-colors duration-200 mr-4 cursor-pointer"
                  aria-label="Back to role selection"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
                    Sign in as {selectedRole.title}
                  </h2>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Please enter your credentials to access Ujala Care CRM.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    className="block text-gray-700 text-sm font-medium mb-2"
                    htmlFor="login-username"
                  >
                    Username
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:border-transparent transition-shadow"
                    required
                  />
                </div>

                <div>
                  <label
                    className="block text-gray-700 text-sm font-medium mb-2"
                    htmlFor="login-password"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-4 py-3 pr-12 bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:border-transparent transition-shadow"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#4d55f5] hover:bg-[#3d45e5] text-white font-bold py-3 px-4 rounded-xl transition-colors duration-200 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Signing In...' : 'Log In'}
                </button>

                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-[#4d55f5] hover:text-[#3d45e5] text-sm font-medium cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Forgot Password Info Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Password Reset Help
              </h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-5">
              For security, passwords are reset directly by your Super Admin
              from <strong>Users &rarr; Reset Password</strong>. Please contact
              your administrator with your username to receive a new password.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="px-4 py-2 bg-[#4d55f5] hover:bg-[#3d45e5] text-white rounded-xl text-sm font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
