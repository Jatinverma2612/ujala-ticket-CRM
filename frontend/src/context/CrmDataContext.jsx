import { createContext, useContext, useEffect, useState } from 'react';
import {
  CUSTOMERS_MASTER,
  INITIAL_COMPLAINTS,
  ITEMS_MASTER,
  PURCHASE_PLACES_MASTER,
  REASONS_MASTER,
  SERVICE_STATIONS,
  SOLUTIONS_MASTER,
  TECHNICIANS_MASTER,
} from '../data/mockCrmData';

const CrmDataContext = createContext(null);

const INITIAL_STATUS_LOGS = [
  {
    id: 'log-1',
    serialNumber: '250BF2154/339',
    ticketNumber: '261209/001/25431',
    status: 'OPEN',
    changedBy: 'Priya Sharma',
    date: '2026-12-09T09:15:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Complaint logged via Telecaller Fast-Entry and assigned to PARVEZ.',
  },
  {
    id: 'log-2',
    serialNumber: 'W102596738',
    ticketNumber: '261209/003/25430',
    status: 'OPEN',
    changedBy: 'Priya Sharma',
    date: '2026-12-09T08:15:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Complaint registered by telecaller.',
  },
  {
    id: 'log-2b',
    serialNumber: 'W102596738',
    ticketNumber: '261209/003/25430',
    status: 'PENDING',
    changedBy: 'Admin',
    date: '2026-12-09T08:40:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Moved to Pending — awaiting Haryana station technician assignment.',
  },
  {
    id: 'log-3a',
    serialNumber: 'TP202600814',
    ticketNumber: '261208/002/25429',
    status: 'OPEN',
    changedBy: 'Priya Sharma',
    date: '2026-12-08T11:20:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Complaint registered for Toofan Plus 2.0 HP.',
  },
  {
    id: 'log-3b',
    serialNumber: 'TP202600814',
    ticketNumber: '261208/002/25429',
    status: 'IN_PROGRESS',
    changedBy: 'Admin',
    date: '2026-12-08T14:05:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Assigned to TOFIQ-JAIPUR; technician en route with spare impeller.',
  },
  {
    id: 'log-4a',
    serialNumber: 'W102596112',
    ticketNumber: '261208/001/25427',
    status: 'OPEN',
    changedBy: 'Priya Sharma',
    date: '2026-12-08T07:10:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Complaint registered by telecaller.',
  },
  {
    id: 'log-4b',
    serialNumber: 'W102596112',
    ticketNumber: '261208/001/25427',
    status: 'IN_PROGRESS',
    changedBy: 'Ramesh Verma',
    date: '2026-12-08T10:30:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Assigned to RAMESH for field inspection.',
  },
  {
    id: 'log-4c',
    serialNumber: 'W102596112',
    ticketNumber: '261208/001/25427',
    status: 'CLOSED',
    changedBy: 'Admin',
    date: '2026-12-08T16:30:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Seal and NRV replaced under warranty; ticket closed.',
  },
];

const INITIAL_USERS = [
  {
    id: 'usr-1',
    name: 'Priya Sharma',
    username: 'priya_telecaller',
    active: true,
    createdAt: '2026-11-12',
  },
  {
    id: 'usr-2',
    name: 'Ramesh Verma',
    username: 'ramesh_support',
    active: true,
    createdAt: '2026-11-18',
  },
];

const PREVIEW_STORAGE_KEY = 'ujala_crm_preview_v1';

// Temporary browser persistence until MongoDB backend APIs are connected.
function readPreviewStorage() {
  try {
    const raw = window.localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePreviewStorage(payload) {
  try {
    window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

function formatTicketPrefix(dateStr, stationCode) {
  const dt = dateStr ? new Date(dateStr) : new Date();
  const yy = String(dt.getFullYear()).slice(-2);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}${mm}${dd}/${stationCode || '001'}`;
}

export function CrmDataProvider({ children }) {
  const [initialSnapshot] = useState(readPreviewStorage);

  const [complaints, setComplaints] = useState(() =>
    Array.isArray(initialSnapshot.complaints)
      ? initialSnapshot.complaints
      : INITIAL_COMPLAINTS
  );
  const [customers, setCustomers] = useState(() =>
    Array.isArray(initialSnapshot.customers)
      ? initialSnapshot.customers
      : CUSTOMERS_MASTER
  );
  const [items, setItems] = useState(() =>
    Array.isArray(initialSnapshot.items) ? initialSnapshot.items : ITEMS_MASTER
  );
  const [reasons, setReasons] = useState(() =>
    Array.isArray(initialSnapshot.reasons)
      ? initialSnapshot.reasons
      : REASONS_MASTER
  );
  const [solutions, setSolutions] = useState(() =>
    Array.isArray(initialSnapshot.solutions)
      ? initialSnapshot.solutions
      : SOLUTIONS_MASTER
  );
  const [technicians, setTechnicians] = useState(() =>
    Array.isArray(initialSnapshot.technicians)
      ? initialSnapshot.technicians
      : TECHNICIANS_MASTER
  );
  const [purchasePlaces, setPurchasePlaces] = useState(() =>
    Array.isArray(initialSnapshot.purchasePlaces)
      ? initialSnapshot.purchasePlaces
      : PURCHASE_PLACES_MASTER
  );
  const [serviceStations, setServiceStations] = useState(() =>
    Array.isArray(initialSnapshot.serviceStations)
      ? initialSnapshot.serviceStations
      : SERVICE_STATIONS
  );
  const [users, setUsers] = useState(() =>
    Array.isArray(initialSnapshot.users) ? initialSnapshot.users : INITIAL_USERS
  );
  const [statusLogs, setStatusLogs] = useState(() =>
    Array.isArray(initialSnapshot.statusLogs)
      ? initialSnapshot.statusLogs
      : INITIAL_STATUS_LOGS
  );
  const [ticketSeq, setTicketSeq] = useState(() =>
    typeof initialSnapshot.ticketSeq === 'number'
      ? initialSnapshot.ticketSeq
      : 25432
  );
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState(null);

  useEffect(() => {
    writePreviewStorage({
      complaints,
      customers,
      items,
      reasons,
      solutions,
      technicians,
      purchasePlaces,
      serviceStations,
      users,
      statusLogs,
      ticketSeq,
    });
  }, [
    complaints,
    customers,
    items,
    reasons,
    solutions,
    technicians,
    purchasePlaces,
    serviceStations,
    users,
    statusLogs,
    ticketSeq,
  ]);

  const retryLoad = () => {
    setDataError(null);
    setDataLoading(false);
  };

  const lookupByPhone = (phone) => {
    const clean = (phone || '').replace(/\D/g, '').trim();
    if (clean.length < 10) return { customer: null, pastTickets: [] };

    const customer =
      customers.find((c) => c.phone.replace(/\D/g, '') === clean) || null;
    const pastTickets = complaints.filter(
      (cmp) => cmp.phone.replace(/\D/g, '') === clean
    );
    return { customer, pastTickets };
  };

  const upsertCustomerFromComplaint = (payload) => {
    const cleanPhone = (payload.phone || '').replace(/\D/g, '');
    if (!cleanPhone) return;

    const combinedAddress =
      payload.address ||
      [payload.flatNo, payload.galiNo, payload.place]
        .filter(Boolean)
        .join(', ');

    setCustomers((prev) => {
      const idx = prev.findIndex(
        (c) => c.phone.replace(/\D/g, '') === cleanPhone
      );
      const record = {
        id: idx >= 0 ? prev[idx].id : `cust-${Date.now()}`,
        name: payload.customerName,
        phone: cleanPhone,
        email: payload.email || '',
        flatNo: payload.flatNo || '',
        galiNo: payload.galiNo || '',
        place: payload.place || '',
        area: payload.area || '',
        landmark: payload.landmark || '',
        address: combinedAddress,
        district: payload.district || '',
        state: payload.state || '',
        country: payload.country || 'India',
        pincode: payload.pincode || '',
      };

      if (idx >= 0) {
        const next = [...prev];
        next[idx] = record;
        return next;
      }
      return [record, ...prev];
    });
  };

  const addStatusLog = ({
    serialNumber,
    ticketNumber,
    status,
    changedBy,
    remarks,
  }) => {
    setStatusLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        serialNumber: serialNumber || 'N/A',
        ticketNumber,
        status,
        changedBy: changedBy || 'Admin',
        date: new Date().toISOString(),
        ipAddress: '127.0.0.1',
        remarks: remarks || '',
      },
      ...prev,
    ]);
  };

  const createComplaint = (payload, actorName = 'Admin') => {
    const station = serviceStations.find(
      (s) => s.code === payload.serviceStationCode
    );
    const customTicket = (payload.ticketNumber || '').trim();
    let ticketNumber = customTicket;

    if (!ticketNumber) {
      const nextSeq = ticketSeq;
      setTicketSeq((prev) => prev + 1);
      ticketNumber = `${formatTicketPrefix(
        payload.complaintDate,
        payload.serviceStationCode
      )}/${nextSeq}`;
    } else if (ticketNumber.endsWith(`/${ticketSeq}`)) {
      setTicketSeq((prev) => prev + 1);
    }

    const newRecord = {
      ...payload,
      id: `cmp-${Date.now()}`,
      ticketNumber,
      serviceStationName: station?.name || payload.serviceStationName || 'DELHI - NCR',
      status: payload.status || 'OPEN',
      solutions: payload.solutions || [],
      chargeType: payload.chargeType || 'FOC',
      chargeAmount: Number(payload.chargeAmount || 0),
      solutionDate: payload.solutionDate || '',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };

    setComplaints((prev) => [newRecord, ...prev]);
    upsertCustomerFromComplaint(newRecord);
    addStatusLog({
      serialNumber: newRecord.serialNumber,
      ticketNumber: newRecord.ticketNumber,
      status: newRecord.status,
      changedBy: actorName,
      remarks: 'Complaint registered.',
    });

    return newRecord;
  };

  const updateComplaint = (id, updates, actorName = 'Admin') => {
    let updatedRecord = null;
    setComplaints((prev) =>
      prev.map((cmp) => {
        if (cmp.id !== id) return cmp;
        const nextStatus = updates.status || cmp.status;
        const resolvedAt =
          nextStatus === 'CLOSED'
            ? cmp.resolvedAt || new Date().toISOString()
            : nextStatus === 'RE_OPEN'
              ? null
              : cmp.resolvedAt;

        updatedRecord = {
          ...cmp,
          ...updates,
          status: nextStatus,
          resolvedAt,
        };
        return updatedRecord;
      })
    );

    if (updatedRecord) {
      upsertCustomerFromComplaint(updatedRecord);
      const summaryParts = [];
      if (updates.status) summaryParts.push(`Status: ${updates.status}`);
      if (updates.assignedTechnician) {
        summaryParts.push(`Technician: ${updates.assignedTechnician}`);
      }
      if (updates.solutions?.length) {
        summaryParts.push(`Solution: ${updates.solutions.join(', ')}`);
      }
      addStatusLog({
        serialNumber: updatedRecord.serialNumber,
        ticketNumber: updatedRecord.ticketNumber,
        status: updatedRecord.status,
        changedBy: actorName,
        remarks:
          updates.remarks ||
          (summaryParts.length > 0
            ? summaryParts.join(' • ')
            : 'Complaint details updated.'),
      });
    }

    return updatedRecord;
  };

  const previewNextTicketNumber = (dateStr, stationCode) =>
    `${formatTicketPrefix(dateStr, stationCode)}/${ticketSeq}`;

  return (
    <CrmDataContext.Provider
      value={{
        complaints,
        setComplaints,
        customers,
        setCustomers,
        items,
        setItems,
        reasons,
        setReasons,
        solutions,
        setSolutions,
        technicians,
        setTechnicians,
        purchasePlaces,
        setPurchasePlaces,
        serviceStations,
        setServiceStations,
        users,
        setUsers,
        statusLogs,
        dataLoading,
        dataError,
        setDataError,
        retryLoad,
        previewNextTicketNumber,
        lookupByPhone,
        createComplaint,
        updateComplaint,
        addStatusLog,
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
