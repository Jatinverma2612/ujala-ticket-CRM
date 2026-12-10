import { Toaster } from 'react-hot-toast';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './components/auth/Login';
import MainLayout from './components/layout/MainLayout';
import Dashboard from './pages/Dashboard/Dashboard';
import ComplaintFormPage from './pages/Complaints/ComplaintFormPage';
import AllComplaintsPage from './pages/Complaints/AllComplaintsPage';
import CustomersPage from './pages/Customers/CustomersPage';
import {
  ItemsMasterPage,
  // ReasonsMasterPage,
  // SolutionsMasterPage,
  // TechniciansMasterPage,
  // PurchasePlacesMasterPage,
  // ServiceStationsMasterPage,
} from './pages/Management/MasterPages';
// import UsersPage from './pages/Management/UsersPage';
// import StatusLogsPage from './pages/Management/StatusLogsPage';
import { ModuleStub, UnauthorizedView } from './components/common/ModuleStub';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f2f2f2]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#5b189b]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function PermissionRoute({ permission, children }) {
  const { hasPermission } = useAuth();
  if (permission && !hasPermission(permission)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return children;
}

export default function App() {
  const { isAuthenticated } = useAuth();

  return (
    <>
      <Toaster position="top-right" />
      <Routes>
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
        />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <PermissionRoute permission="dashboard:view">
                <Dashboard />
              </PermissionRoute>
            }
          />
          <Route
            path="complaints/new"
            element={
              <PermissionRoute permission="complaints:create">
                <ComplaintFormPage />
              </PermissionRoute>
            }
          />
          <Route
            path="complaints/:id/edit"
            element={
              <PermissionRoute permission="complaints:edit">
                <ComplaintFormPage />
              </PermissionRoute>
            }
          />
          <Route
            path="complaints"
            element={
              <PermissionRoute permission="complaints:view">
                <AllComplaintsPage />
              </PermissionRoute>
            }
          />
          <Route
            path="customers"
            element={
              <PermissionRoute permission="customers:view">
                <CustomersPage />
              </PermissionRoute>
            }
          />

          {/* Management Modules: Categories enabled; modules after Categories temporarily stubbed */}
          <Route
            path="management/categories"
            element={
              <PermissionRoute permission="management:view">
                <ItemsMasterPage />
              </PermissionRoute>
            }
          />
          <Route
            path="management/items"
            element={<Navigate to="/management/categories" replace />}
          />
          <Route
            path="management/status-logs"
            element={
              <PermissionRoute permission="status_logs:view">
                {/* <StatusLogsPage /> */}
                <ModuleStub title="Status Logs" />
              </PermissionRoute>
            }
          />
          <Route
            path="management/reasons"
            element={
              <PermissionRoute permission="management:view">
                {/* <ReasonsMasterPage /> */}
                <ModuleStub title="Reasons" />
              </PermissionRoute>
            }
          />
          <Route
            path="management/solutions"
            element={
              <PermissionRoute permission="management:view">
                {/* <SolutionsMasterPage /> */}
                <ModuleStub title="Solutions" />
              </PermissionRoute>
            }
          />

          {/* Separate Top-Level Operational Modules */}
          <Route
            path="technicians"
            element={
              <PermissionRoute permission="management:view">
                {/* <TechniciansMasterPage /> */}
                <ModuleStub title="Technicians" />
              </PermissionRoute>
            }
          />
          <Route
            path="management/technicians"
            element={<Navigate to="/technicians" replace />}
          />
          <Route
            path="users"
            element={
              <PermissionRoute permission="users:manage">
                {/* <UsersPage /> */}
                <ModuleStub title="Users" />
              </PermissionRoute>
            }
          />
          <Route
            path="purchase-places"
            element={
              <PermissionRoute permission="management:view">
                {/* <PurchasePlacesMasterPage /> */}
                <ModuleStub title="Purchase Places" />
              </PermissionRoute>
            }
          />
          <Route
            path="service-stations"
            element={
              <PermissionRoute permission="management:view">
                {/* <ServiceStationsMasterPage /> */}
                <ModuleStub title="Service Station" />
              </PermissionRoute>
            }
          />
          <Route
            path="status-logs"
            element={<Navigate to="/management/status-logs" replace />}
          />

          <Route path="unauthorized" element={<UnauthorizedView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}
