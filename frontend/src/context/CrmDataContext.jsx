import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import axiosClient from '../api/axiosClient';
import { useAuth } from './AuthContext';

const CrmDataContext = createContext(null);

function formatTicketPrefix(dateStr, stationCode) {
  const dt = dateStr ? new Date(dateStr) : new Date();
  const valid = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const yy = String(valid.getFullYear()).slice(-2);
  const mm = String(valid.getMonth() + 1).padStart(2, '0');
  const dd = String(valid.getDate()).padStart(2, '0');
  return `${yy}${mm}${dd}/${stationCode || '001'}`;
}

export function CrmDataProvider({ children }) {
  const { isAuthenticated, hasPermission } = useAuth();

  const [items, setItems] = useState([]);
  const [reasons, setReasons] = useState([]);
  const [solutions, setSolutions] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [purchasePlaces, setPurchasePlaces] = useState([]);
  const [serviceStations, setServiceStations] = useState([]);
  const [users, setUsers] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState(null);

  const canViewMasters =
    hasPermission('management:view') ||
    hasPermission('complaints:view') ||
    hasPermission('complaints:create');
  const canManageUsers = hasPermission('users:manage');

  const clearAllState = useCallback(() => {
    setItems([]);
    setReasons([]);
    setSolutions([]);
    setTechnicians([]);
    setPurchasePlaces([]);
    setServiceStations([]);
    setUsers([]);
    setDataError(null);
    setDataLoading(false);
  }, []);

  const loadAllData = useCallback(async () => {
    if (!isAuthenticated) {
      clearAllState();
      return;
    }

    setDataLoading(true);
    setDataError(null);

    try {
      const tasks = [];

      if (canViewMasters) {
        tasks.push(
          axiosClient
            .get('/masters/categories')
            .then((res) => setItems(res.data?.data || [])),
          axiosClient
            .get('/masters/reasons')
            .then((res) => setReasons(res.data?.data || [])),
          axiosClient
            .get('/masters/solutions')
            .then((res) => setSolutions(res.data?.data || [])),
          axiosClient
            .get('/masters/technicians')
            .then((res) => setTechnicians(res.data?.data || [])),
          axiosClient
            .get('/masters/purchase-places')
            .then((res) => setPurchasePlaces(res.data?.data || [])),
          axiosClient
            .get('/masters/service-stations')
            .then((res) => setServiceStations(res.data?.data || []))
        );
      }
      if (canManageUsers) {
        tasks.push(
          axiosClient
            .get('/users')
            .then((res) => setUsers(res.data?.data || []))
        );
      }

      const results = await Promise.allSettled(tasks);
      const firstFailure = results.find((r) => r.status === 'rejected');
      if (firstFailure) {
        setDataError(
          firstFailure.reason?.message || 'Failed to load data from server.'
        );
      }
    } catch (error) {
      setDataError(error?.message || 'Failed to load data from server.');
    } finally {
      setDataLoading(false);
    }
  }, [
    isAuthenticated,
    canViewMasters,
    canManageUsers,
    clearAllState,
  ]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const masterSetterMap = {
    categories: setItems,
    reasons: setReasons,
    solutions: setSolutions,
    technicians: setTechnicians,
    'purchase-places': setPurchasePlaces,
    'service-stations': setServiceStations,
  };

  const createMasterRecord = async (resource, payload) => {
    const res = await axiosClient.post(`/masters/${resource}`, payload);
    const created = res.data?.data;
    const setter = masterSetterMap[resource];
    if (setter && created) {
      setter((prev) => [created, ...prev]);
    }
    return created;
  };

  const updateMasterRecord = async (resource, id, payload) => {
    const res = await axiosClient.patch(`/masters/${resource}/${id}`, payload);
    const updated = res.data?.data;
    const setter = masterSetterMap[resource];
    if (setter && updated) {
      setter((prev) => prev.map((item) => (item.id === id ? updated : item)));
    }
    return updated;
  };

  const deleteMasterRecord = async (resource, id) => {
    await axiosClient.delete(`/masters/${resource}/${id}`);
    const setter = masterSetterMap[resource];
    if (setter) {
      setter((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const createUserRecord = async (payload) => {
    const res = await axiosClient.post('/users', payload);
    const created = res.data?.data;
    if (created) {
      setUsers((prev) => [created, ...prev]);
    }
    return created;
  };

  const updateUserRecord = async (id, payload) => {
    const res = await axiosClient.patch(`/users/${id}`, payload);
    const updated = res.data?.data;
    if (updated) {
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    }
    return updated;
  };

  const resetUserPassword = async (id, newPassword) => {
    const res = await axiosClient.post(`/users/${id}/reset-password`, {
      newPassword,
    });
    return res.data;
  };

  const deleteUserRecord = async (id) => {
    await axiosClient.delete(`/users/${id}`);
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };

  const lookupByPhone = async (phone) => {
    const clean = (phone || '').replace(/\D/g, '').trim();
    if (clean.length < 10) return { customer: null, pastTickets: [] };
    const res = await axiosClient.get(`/customers/lookup/${clean}`);
    return {
      customer: res.data?.customer || null,
      pastTickets: res.data?.pastTickets || [],
    };
  };

  const previewNextTicketNumber = useCallback(
    async (dateStr, stationCode) => {
      try {
        const res = await axiosClient.get('/complaints/next-ticket', {
          params: { date: dateStr || '', stationCode: stationCode || '001' },
        });
        return (
          res.data?.ticketNumber ||
          `${formatTicketPrefix(dateStr, stationCode)}/25432`
        );
      } catch {
        return `${formatTicketPrefix(dateStr, stationCode)}/25432`;
      }
    },
    []
  );

  const createComplaint = async (payload) => {
    const res = await axiosClient.post('/complaints', payload);
    return res.data?.data;
  };

  const updateComplaint = async (id, updates) => {
    const res = await axiosClient.patch(`/complaints/${id}`, updates);
    return res.data?.data;
  };

  return (
    <CrmDataContext.Provider
      value={{
        items,
        reasons,
        solutions,
        technicians,
        purchasePlaces,
        serviceStations,
        users,
        dataLoading,
        dataError,
        setDataError,
        retryLoad: loadAllData,
        createMasterRecord,
        updateMasterRecord,
        deleteMasterRecord,
        createUserRecord,
        updateUserRecord,
        resetUserPassword,
        deleteUserRecord,
        previewNextTicketNumber,
        lookupByPhone,
        createComplaint,
        updateComplaint,
      }}
    >
      {children}
    </CrmDataContext.Provider>
  );
}

export function useCrmData() {
  const ctx = useContext(CrmDataContext);
  if (!ctx) {
    throw new Error('useCrmData must be used within a CrmDataProvider');
  }
  return ctx;
}
