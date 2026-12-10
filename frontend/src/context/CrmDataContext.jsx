import { createContext, useContext, useState } from 'react';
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
    changedBy: 'Admin',
    date: '2026-12-09T09:15:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Complaint logged via Telecaller Fast-Entry.',
  },
  {
    id: 'log-2',
    serialNumber: 'W102596738',
    ticketNumber: '261209/003/25430',
    status: 'PENDING',
    changedBy: 'Priya Sharma',
    date: '2026-12-09T08:40:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Awaiting Haryana station technician assignment.',
  },
  {
    id: 'log-3',
    serialNumber: 'W102596112',
    ticketNumber: '261208/001/25427',
    status: 'CLOSED',
    changedBy: 'Admin',
    date: '2026-12-08T16:30:00Z',
    ipAddress: '127.0.0.1',
    remarks: 'Seal and NRV replaced under warranty.',
  },
];

function formatTicketPrefix(dateStr, stationCode) {
  const dt = dateStr ? new Date(dateStr) : new Date();
  const yy = String(dt.getFullYear()).slice(-2);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}${mm}${dd}/${stationCode || '001'}`;
}

export function CrmDataProvider({ children }) {
  const [complaints, setComplaints] = useState(INITIAL_COMPLAINTS);
  const [customers, setCustomers] = useState(CUSTOMERS_MASTER);
  const [items, setItems] = useState(ITEMS_MASTER);
  const [reasons, setReasons] = useState(REASONS_MASTER);
  const [solutions, setSolutions] = useState(SOLUTIONS_MASTER);
  const [technicians, setTechnicians] = useState(TECHNICIANS_MASTER);
  const [purchasePlaces, setPurchasePlaces] = useState(PURCHASE_PLACES_MASTER);
  const [serviceStations, setServiceStations] = useState(SERVICE_STATIONS);
  const [statusLogs, setStatusLogs] = useState(INITIAL_STATUS_LOGS);
  const [ticketSeq, setTicketSeq] = useState(25432);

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

    const initialStatus = payload.assignedTechnician ? 'OPEN' : 'PENDING';
    const newRecord = {
      ...payload,
      id: `cmp-${Date.now()}`,
      ticketNumber,
      serviceStationName: station?.name || payload.serviceStationName || 'DELHI - NCR',
      status: payload.status || initialStatus,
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
      addStatusLog({
        serialNumber: updatedRecord.serialNumber,
        ticketNumber: updatedRecord.ticketNumber,
        status: updatedRecord.status,
        changedBy: actorName,
        remarks:
          updates.remarks ||
          (updates.assignedTechnician
            ? `Updated / Assigned to ${updates.assignedTechnician}`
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
        statusLogs,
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
