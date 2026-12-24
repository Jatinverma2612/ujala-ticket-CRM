import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Phone,
  ShieldCheck,
  ShieldAlert,
  X,
  Save,
  Plus,
  Sparkles,
  History,
  Printer,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useCrmData } from '../../context/CrmDataContext';
import SearchableSelect from '../../components/common/SearchableSelect';
import MultiSelectDropdown from '../../components/common/MultiSelectDropdown';
import { downloadJobSlipPdf } from '../../utils/jobSlipPdf';

const INDIAN_STATES = [
  'Delhi',
  'Haryana',
  'Rajasthan',
  'Uttar Pradesh',
  'Punjab',
  'Uttarakhand',
  'Madhya Pradesh',
  'Bihar',
  'Gujarat',
  'Maharashtra',
  'Other',
];

function getEmptyForm() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    serialNumber: '',
    phone: '',
    ticketNumber: '',
    flatNo: '',
    galiNo: '',
    place: '',
    area: '',
    landmark: '',
    pincode: '',
    address: '',
    complaintDate: today,
    purchaseDate: '',
    purchaseFrom: '',
    purchaseProof: '',
    itemName: '',
    itemCode: '',
    customerName: '',
    email: '',
    state: 'Delhi',
    district: '',
    serviceStationCode: '001',
    warrantyStatus: 'AUTO',
    warrantyMonths: 12,
    warrantyExpiryDate: '',
    warrantyNotes: '',
    description: '',
    reasons: [],
    assignedTechnician: '',
    status: 'OPEN',
    solutions: [],
    solutionDate: '',
    chargeType: 'FOC',
    chargeAmount: 0,
    remarks: '',
  };
}

function buildStreetAddress({ flatNo, galiNo, place }) {
  return [flatNo, galiNo, place]
    .map((p) => (p || '').trim())
    .filter(Boolean)
    .join(', ');
}

function computeWarrantyInfo(purchaseDateStr, warrantyMonths = 12) {
  if (!purchaseDateStr) return null;
  const purchase = new Date(purchaseDateStr);
  if (Number.isNaN(purchase.getTime())) return null;

  const now = new Date();
  const diffDays = Math.floor((now - purchase) / 86400000);
  if (diffDays < 0) return null;

  const years = Math.floor(diffDays / 365);
  const months = Math.floor(diffDays / 30);
  const ageLabel =
    years >= 1
      ? `${years} year(s) ago`
      : months >= 1
        ? `${months} month(s) ago`
        : `${diffDays} day(s) ago`;

  const expiry = new Date(purchase);
  expiry.setMonth(expiry.getMonth() + Number(warrantyMonths || 12));
  const remainingDays = Math.ceil((expiry - now) / 86400000);

  return {
    ageLabel,
    inWarranty: now <= expiry,
    remainingDays,
    expiryStr: expiry.toISOString().slice(0, 10),
  };
}

export default function ComplaintFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const prefillPhone = searchParams.get('phone') || '';
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    items,
    reasons,
    solutions,
    technicians,
    purchasePlaces,
    serviceStations,
    dataLoading,
    previewNextTicketNumber,
    lookupByPhone,
    createComplaint,
    updateComplaint,
  } = useCrmData();

  const [fetchedComplaint, setFetchedComplaint] = useState(null);
  const [fetchingComplaint, setFetchingComplaint] = useState(Boolean(id));
  const [fetchError, setFetchError] = useState('');

  const loadComplaint = useCallback(async () => {
    if (!isEdit || !id) {
      setFetchedComplaint(null);
      setFetchingComplaint(false);
      setFetchError('');
      return;
    }

    setFetchingComplaint(true);
    setFetchError('');
    try {
      const res = await axiosClient.get(`/complaints/${id}`);
      setFetchedComplaint(res.data?.data || null);
    } catch (err) {
      setFetchedComplaint(null);
      setFetchError(err?.message || 'Failed to load complaint details.');
    } finally {
      setFetchingComplaint(false);
    }
  }, [isEdit, id]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  const existingComplaint = fetchedComplaint;

  const [form, setForm] = useState(() => getEmptyForm());
  const [isCustomTicket, setIsCustomTicket] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [phoneMatch, setPhoneMatch] = useState({ customer: null, pastTickets: [] });
  const [autoFilledPhone, setAutoFilledPhone] = useState('');
  const [serialMatches, setSerialMatches] = useState([]);
  const [serialMatchTotal, setSerialMatchTotal] = useState(0);

  useEffect(() => {
    let active = true;

    async function initForm() {
      if (isEdit && existingComplaint) {
        setForm({
          ...getEmptyForm(),
          ...existingComplaint,
          place: existingComplaint.place || existingComplaint.address || '',
        });
        setIsCustomTicket(true);
        return;
      }

      if (!isEdit) {
        const base = getEmptyForm();
        setIsCustomTicket(false);
        const ticketPreview = await previewNextTicketNumber(
          base.complaintDate,
          base.serviceStationCode
        );
        if (!active) return;
        base.ticketNumber = ticketPreview;

        if (prefillPhone) {
          const clean = prefillPhone.replace(/[^\d]/g, '').slice(0, 10);
          try {
            const match = await lookupByPhone(clean);
            if (!active) return;
            setPhoneMatch(match);
            setAutoFilledPhone(clean);
            if (match.customer) {
              setForm({
                ...base,
                phone: clean,
                customerName: match.customer.name || '',
                email: match.customer.email || '',
                flatNo: match.customer.flatNo || '',
                galiNo: match.customer.galiNo || '',
                place: match.customer.place || match.customer.address || '',
                area: match.customer.area || '',
                landmark: match.customer.landmark || '',
                district: match.customer.district || '',
                state: match.customer.state || 'Delhi',
                pincode: match.customer.pincode || '',
              });
              return;
            }
          } catch {
            // Fall back to empty customer form if lookup fails
          }
          if (active) setForm({ ...base, phone: clean });
          return;
        }

        setForm(base);
        setPhoneMatch({ customer: null, pastTickets: [] });
        setAutoFilledPhone('');
      }
    }

    initForm();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, existingComplaint, prefillPhone]);

  useEffect(() => {
    let active = true;
    if (!isEdit && !isCustomTicket) {
      previewNextTicketNumber(form.complaintDate, form.serviceStationCode).then(
        (autoTicket) => {
          if (!active) return;
          setForm((prev) =>
            prev.ticketNumber === autoTicket
              ? prev
              : { ...prev, ticketNumber: autoTicket }
          );
        }
      );
    }
    return () => {
      active = false;
    };
  }, [isEdit, isCustomTicket, form.complaintDate, form.serviceStationCode, previewNextTicketNumber]);

  const selectedItem = useMemo(
    () => items.find((itm) => itm.name === form.itemName) || null,
    [items, form.itemName]
  );

  const warrantyInfo = useMemo(
    () => computeWarrantyInfo(form.purchaseDate, form.warrantyMonths),
    [form.purchaseDate, form.warrantyMonths]
  );

  const resolvedWarrantyStatus = useMemo(() => {
    if (form.warrantyStatus !== 'AUTO') return form.warrantyStatus;
    if (!warrantyInfo) return 'UNKNOWN';
    return warrantyInfo.inWarranty ? 'IN_WARRANTY' : 'OUT_OF_WARRANTY';
  }, [form.warrantyStatus, warrantyInfo]);

  useEffect(() => {
    const clean = (form.serialNumber || '').trim();
    const lower = clean.toLowerCase();
    if (clean.length < 3 || lower === '000' || lower === 'nil') {
      setSerialMatches([]);
      setSerialMatchTotal(0);
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await axiosClient.get('/complaints', {
          params: { search: clean, limit: 20 },
        });
        if (cancelled) return;
        const rows = res.data?.data || [];
        const exact = rows.filter(
          (c) =>
            c.id !== id &&
            (c.serialNumber || '').trim().toLowerCase() === lower
        );
        setSerialMatches(exact);
        setSerialMatchTotal(exact.length);
      } catch {
        if (!cancelled) {
          setSerialMatches([]);
          setSerialMatchTotal(0);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.serialNumber, id]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const applyCustomerAutofill = (customer) => {
    if (!customer) return;
    setForm((prev) => ({
      ...prev,
      customerName: customer.name || prev.customerName,
      email: customer.email || prev.email,
      flatNo: customer.flatNo || prev.flatNo,
      galiNo: customer.galiNo || prev.galiNo,
      place: customer.place || customer.address || prev.place,
      area: customer.area || prev.area,
      landmark: customer.landmark || prev.landmark,
      district: customer.district || prev.district,
      state: customer.state || prev.state,
      pincode: customer.pincode || prev.pincode,
    }));
  };

  const handlePhoneChange = async (rawValue) => {
    const clean = rawValue.replace(/[^\d]/g, '').slice(0, 10);
    handleFieldChange('phone', clean);

    if (clean.length === 10) {
      try {
        const match = await lookupByPhone(clean);
        setPhoneMatch(match);
        if (match.customer && !isEdit && autoFilledPhone !== clean) {
          applyCustomerAutofill(match.customer);
          setAutoFilledPhone(clean);
          toast.success(`Customer "${match.customer.name}" auto-filled`);
        }
      } catch {
        setPhoneMatch({ customer: null, pastTickets: [] });
      }
    } else {
      setPhoneMatch({ customer: null, pastTickets: [] });
    }
  };

  const validateAndBuildPayload = () => {
    if (!form.phone || form.phone.length < 10) {
      toast.error('Please enter a valid 10-digit Phone Number.');
      return null;
    }
    if (!form.ticketNumber.trim()) {
      toast.error('Ticket Number is required.');
      return null;
    }

    const streetAddress = buildStreetAddress(form);
    const trimmedArea = (form.area || '').trim();
    if (!streetAddress && !trimmedArea) {
      toast.error('Please enter Address details (Flat/House No, Place, or Area).');
      return null;
    }
    if (!form.itemName) {
      toast.error('Please select a Category / Model Name.');
      return null;
    }
    if (!form.customerName.trim()) {
      toast.error('Customer Name is required.');
      return null;
    }
    if (!form.serviceStationCode) {
      toast.error('Please select a Service Station.');
      return null;
    }

    const effectiveWarrantyExpiry =
      form.warrantyExpiryDate || warrantyInfo?.expiryStr || '';
    const effectiveChargeType =
      resolvedWarrantyStatus === 'OUT_OF_WARRANTY' ||
      resolvedWarrantyStatus === 'NO_PROOF'
        ? form.chargeType === 'FOC'
          ? 'ON_CHARGE'
          : form.chargeType
        : form.chargeType;

    return {
      ...form,
      ticketNumber: form.ticketNumber.trim(),
      address: streetAddress || trimmedArea,
      itemCode: selectedItem?.code || form.itemCode || '',
      warrantyStatus: resolvedWarrantyStatus,
      warrantyExpiryDate: effectiveWarrantyExpiry,
      chargeType: effectiveChargeType,
    };
  };

  const handleDownloadJobSlip = async () => {
    try {
      await downloadJobSlipPdf(existingComplaint);
    } catch (error) {
      toast.error(error?.message || 'Failed to generate Job Slip PDF.');
    }
  };

  const handleSave = async (mode) => {
    if (isSaving) return;
    const payload = validateAndBuildPayload();
    if (!payload) return;

    setIsSaving(true);
    try {
      const actor = user?.name || 'Admin';
      if (isEdit && existingComplaint) {
        await updateComplaint(existingComplaint.id, payload, actor);
        toast.success(`Updated ticket ${payload.ticketNumber}`);
      } else {
        const created = await createComplaint(payload, actor);
        toast.success(`Ticket ${created.ticketNumber} created!`);
      }

      if (mode === 'create_new') {
        const nextForm = getEmptyForm();
        nextForm.ticketNumber = await previewNextTicketNumber(
          nextForm.complaintDate,
          nextForm.serviceStationCode
        );
        setIsCustomTicket(false);
        setForm(nextForm);
        setPhoneMatch({ customer: null, pastTickets: [] });
        setAutoFilledPhone('');
        if (isEdit) navigate('/complaints/new');
        return;
      }

      navigate('/complaints');
    } catch (error) {
      toast.error(error?.message || 'Failed to save complaint.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isEdit && (dataLoading || fetchingComplaint) && !existingComplaint) {
    return (
      <div className="bg-white rounded-2xl p-10 border border-gray-100 text-center max-w-lg mx-auto mt-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#5b189b] mx-auto mb-3" />
        <p className="text-sm text-gray-500">Loading complaint details...</p>
      </div>
    );
  }

  if (isEdit && !existingComplaint) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-gray-100 text-center max-w-lg mx-auto mt-8">
        <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
          <AlertCircle className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-bold text-gray-900">
          {fetchError ? 'Unable to Load Complaint' : 'Complaint Not Found'}
        </h2>
        {fetchError && (
          <p className="text-sm text-gray-500 mt-1">{fetchError}</p>
        )}
        <div className="mt-5 flex items-center justify-center gap-2.5">
          {fetchError && (
            <button
              type="button"
              onClick={loadComplaint}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4d55f5] hover:bg-[#3d45e5] text-white rounded-lg text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/complaints')}
            className="px-4 py-2 border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-semibold cursor-pointer"
          >
            Back to Complaint List
          </button>
        </div>
      </div>
    );
  }

  const itemOptions = items
    .filter((i) => i.active !== false || i.name === form.itemName)
    .map((i) => ({
      value: i.name,
      label: i.name,
      sublabel: i.code,
      warrantyMonths: i.warrantyMonths || 12,
    }));
  const purchasePlaceOptions = purchasePlaces
    .filter((p) => p.active !== false || p.name === form.purchaseFrom)
    .map((p) => ({ value: p.name, label: p.name, sublabel: p.code }));
  const stationOptions = serviceStations
    .filter((s) => s.active !== false || s.code === form.serviceStationCode)
    .map((s) => ({
      value: s.code,
      label: `${s.name} [${s.code}]`,
      sublabel: s.code,
    }));
  const reasonOptions = reasons
    .filter(
      (r) => r.active !== false || (form.reasons || []).includes(r.name)
    )
    .map((r) => ({ value: r.name, label: r.name, sublabel: r.code }));
  const solutionOptions = solutions
    .filter(
      (s) => s.active !== false || (form.solutions || []).includes(s.name)
    )
    .map((s) => ({ value: s.name, label: s.name, sublabel: s.code }));
  const stateOptions = INDIAN_STATES.map((s) => ({ value: s, label: s }));
  const techOptions = technicians
    .filter((t) => t.active !== false || t.name === form.assignedTechnician)
    .map((t) => ({
      value: t.name,
      label: t.name,
      sublabel: `Stn ${t.stationCode}`,
    }));

  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs p-6 space-y-5">
      {/* Header matching Saniiro "Report an Issue" */}
      <div className="relative flex items-center justify-center border-b border-gray-100 pb-4">
        <div className="text-center">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {isEdit ? 'Revitalizing Existing Issues' : 'Report an Issue'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {isEdit
              ? 'Improvements and updates of an existing complaint.'
              : 'Create a new report for an issue.'}
          </p>
        </div>

        <div className="absolute right-0 top-0 flex items-center gap-2">
          {isEdit && existingComplaint && (
            <button
              type="button"
              onClick={handleDownloadJobSlip}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              title="Download Job Slip"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Job Slip</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/complaints')}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Live Returning Customer Banner */}
      {phoneMatch.customer && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-xs text-emerald-900">
            <Sparkles className="w-4 h-4 text-emerald-700 flex-shrink-0" />
            <div>
              <span className="font-bold">
                Returning Customer: {phoneMatch.customer.name}
              </span>{' '}
              — {phoneMatch.pastTickets.length} previous ticket(s)
              {phoneMatch.pastTickets[0] && (
                <span className="ml-2 inline-flex items-center gap-1 font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
                  <History className="w-3 h-3" />
                  {phoneMatch.pastTickets[0].ticketNumber}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => applyCustomerAutofill(phoneMatch.customer)}
            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer self-start sm:self-center"
          >
            Re-Apply
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave('save');
        }}
        className="space-y-4"
      >
        {/* FIRST PRIORITY ROW: Product S.No, Phone No., Ticket No. (Editable!) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Product S.No (Serial Number)
            </label>
            <input
              type="text"
              value={form.serialNumber}
              onChange={(e) =>
                handleFieldChange('serialNumber', e.target.value)
              }
              placeholder="CR/0001"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
            />
            {serialMatchTotal > 0 && (
              <p className="text-[11px] text-amber-700 font-medium mt-1">
                Matched {serialMatchTotal} past ticket(s):{' '}
                {serialMatches[0]?.ticketNumber}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Phone Number <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="98xxxxxxxx"
                className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-gray-700">
                Ticket Number <span className="text-rose-500">*</span>
              </label>
              {isCustomTicket && !isEdit && (
                <button
                  type="button"
                  onClick={() => setIsCustomTicket(false)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5b189b] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Auto</span>
                </button>
              )}
            </div>
            <input
              type="text"
              value={form.ticketNumber}
              onChange={(e) => {
                setIsCustomTicket(true);
                handleFieldChange('ticketNumber', e.target.value);
              }}
              placeholder="YYMMDD/001/Sequence"
              className="w-full px-3.5 py-2.5 bg-purple-50/60 border border-purple-200 rounded-lg text-sm font-mono font-bold text-[#5b189b] focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
              required
            />
          </div>
        </div>

        {/* SECOND PRIORITY BLOCK: Structured Address */}
        <div className="p-4 rounded-xl bg-gray-50/70 border border-gray-200 space-y-3">
          <div className="text-xs font-bold text-gray-700 uppercase tracking-wide">
            Address Details <span className="text-rose-500">*</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Flat No. / House No.
              </label>
              <input
                type="text"
                value={form.flatNo}
                onChange={(e) => handleFieldChange('flatNo', e.target.value)}
                placeholder="e.g. H.No 629-D / Flat 12"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Gali No.
              </label>
              <input
                type="text"
                value={form.galiNo}
                onChange={(e) => handleFieldChange('galiNo', e.target.value)}
                placeholder="e.g. Gali No. 4"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Place
              </label>
              <input
                type="text"
                value={form.place}
                onChange={(e) => handleFieldChange('place', e.target.value)}
                placeholder="e.g. Inder Enclave, Prem Nagar"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Area
              </label>
              <input
                type="text"
                value={form.area}
                onChange={(e) => handleFieldChange('area', e.target.value)}
                placeholder="Area"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Landmark
              </label>
              <input
                type="text"
                value={form.landmark}
                onChange={(e) => handleFieldChange('landmark', e.target.value)}
                placeholder="e.g. Near Shiv Mandir"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Pincode
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.pincode}
                onChange={(e) =>
                  handleFieldChange(
                    'pincode',
                    e.target.value.replace(/[^\d]/g, '')
                  )
                }
                placeholder="123456"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>
          </div>
        </div>

        {/* RENTAL SOFTWARE STANDARD ORDER */}
        {/* Row: Complaint Date, Purchase Date, Purchase From, Purchase Proof */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Complaint Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={form.complaintDate}
              onChange={(e) =>
                handleFieldChange('complaintDate', e.target.value)
              }
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Purchase Date
            </label>
            <input
              type="date"
              value={form.purchaseDate}
              onChange={(e) =>
                handleFieldChange('purchaseDate', e.target.value)
              }
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Purchase From
            </label>
            <SearchableSelect
              options={purchasePlaceOptions}
              value={form.purchaseFrom}
              onChange={(val) => handleFieldChange('purchaseFrom', val)}
              placeholder="Select"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Purchase Proof
            </label>
            <input
              type="text"
              value={form.purchaseProof}
              onChange={(e) =>
                handleFieldChange('purchaseProof', e.target.value)
              }
              placeholder="Receipt/Invoice/Card-Statement"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
            />
          </div>
        </div>

        {/* Row: Category / Model Name, Customer Name, Email */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Category / Model Name <span className="text-rose-500">*</span>
            </label>
            <SearchableSelect
              options={itemOptions}
              value={form.itemName}
              onChange={(val, opt) => {
                handleFieldChange('itemName', val);
                handleFieldChange('itemCode', opt?.sublabel || '');
                if (opt?.warrantyMonths) {
                  handleFieldChange('warrantyMonths', opt.warrantyMonths);
                }
              }}
              placeholder="Select"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Customer Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.customerName}
              onChange={(e) =>
                handleFieldChange('customerName', e.target.value)
              }
              placeholder="Customer Name"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => handleFieldChange('email', e.target.value)}
              placeholder="you@complaint.com"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
            />
          </div>
        </div>

        {/* WARRANTY MODULE */}
        <div className="p-4 rounded-xl bg-purple-50/40 border border-purple-200/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#5b189b] uppercase tracking-wide flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Warranty Details</span>
            </div>

            {resolvedWarrantyStatus === 'IN_WARRANTY' ||
            resolvedWarrantyStatus === 'EXTENDED_WARRANTY' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                IN WARRANTY (FOC)
                {warrantyInfo ? ` • ${warrantyInfo.ageLabel} (${warrantyInfo.remainingDays}d left)` : ''}
              </span>
            ) : resolvedWarrantyStatus === 'OUT_OF_WARRANTY' ||
              resolvedWarrantyStatus === 'NO_PROOF' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                <ShieldAlert className="w-3.5 h-3.5" />
                {resolvedWarrantyStatus === 'NO_PROOF'
                  ? 'WARRANTY VOID / NO PROOF'
                  : 'OUT OF WARRANTY (ON CHARGE)'}
                {warrantyInfo ? ` • ${warrantyInfo.ageLabel}` : ''}
              </span>
            ) : (
              <span className="text-xs text-gray-500">
                Select Purchase Date or set Warranty Status manually
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Warranty Status
              </label>
              <select
                value={form.warrantyStatus}
                onChange={(e) =>
                  handleFieldChange('warrantyStatus', e.target.value)
                }
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              >
                <option value="AUTO">Auto (From Purchase Date)</option>
                <option value="IN_WARRANTY">In Warranty (FOC)</option>
                <option value="OUT_OF_WARRANTY">Out of Warranty (Paid)</option>
                <option value="EXTENDED_WARRANTY">Extended Warranty</option>
                <option value="NO_PROOF">No Proof / Void</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Warranty Period (Months)
              </label>
              <input
                type="number"
                min="0"
                max="120"
                value={form.warrantyMonths}
                onChange={(e) =>
                  handleFieldChange(
                    'warrantyMonths',
                    Math.max(0, Number(e.target.value || 0))
                  )
                }
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Valid Till (Expiry Date)
              </label>
              <input
                type="date"
                value={form.warrantyExpiryDate || warrantyInfo?.expiryStr || ''}
                onChange={(e) =>
                  handleFieldChange('warrantyExpiryDate', e.target.value)
                }
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Warranty Remarks
              </label>
              <input
                type="text"
                value={form.warrantyNotes}
                onChange={(e) =>
                  handleFieldChange('warrantyNotes', e.target.value)
                }
                placeholder="e.g. Warranty card verified"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>
          </div>
        </div>

        {/* Row: State, District, Service Station */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              State
            </label>
            <SearchableSelect
              options={stateOptions}
              value={form.state}
              onChange={(val) => handleFieldChange('state', val)}
              placeholder="Select"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              District
            </label>
            <input
              type="text"
              value={form.district}
              onChange={(e) => handleFieldChange('district', e.target.value)}
              placeholder="District"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Service Station <span className="text-rose-500">*</span>
            </label>
            <SearchableSelect
              options={stationOptions}
              value={form.serviceStationCode}
              onChange={(val) => handleFieldChange('serviceStationCode', val)}
              placeholder="Select"
              allowClear={false}
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            Description
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            placeholder="What's the customer complaint?"
            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
          />
        </div>

        {/* Solution (disabled on create, editable on update — matching Saniiro) */}
        {!isEdit ? (
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Solution
            </label>
            <textarea
              rows={2}
              disabled
              value=""
              placeholder="Solution will be provided after field technician visit."
              className="w-full px-3.5 py-2.5 bg-gray-200/70 border border-gray-200 rounded-lg text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-gray-50/70 border border-gray-200 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => handleFieldChange('status', e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
                >
                  <option value="OPEN">Open</option>
                  <option value="PENDING">Pending</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="CLOSED">Closed</option>
                  <option value="RE_OPEN">Re-Open</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Assigned Technician
                </label>
                <SearchableSelect
                  options={techOptions}
                  value={form.assignedTechnician}
                  onChange={(val) =>
                    handleFieldChange('assignedTechnician', val)
                  }
                  placeholder="Select Technician"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Charge Type
                  </label>
                  <select
                    value={form.chargeType}
                    onChange={(e) => {
                      const next = e.target.value;
                      handleFieldChange('chargeType', next);
                      if (next === 'FOC') handleFieldChange('chargeAmount', 0);
                    }}
                    className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm"
                  >
                    <option value="FOC">FOC</option>
                    <option value="ON_CHARGE">On Charge</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Amount
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={form.chargeType !== 'ON_CHARGE'}
                    value={form.chargeAmount}
                    onChange={(e) =>
                      handleFieldChange('chargeAmount', Number(e.target.value))
                    }
                    className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Fault Reason(s)
                </label>
                <MultiSelectDropdown
                  options={reasonOptions}
                  values={form.reasons}
                  onChange={(vals) => handleFieldChange('reasons', vals)}
                  placeholder="Select reasons..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Solution(s)
                </label>
                <MultiSelectDropdown
                  options={solutionOptions}
                  values={form.solutions}
                  onChange={(vals) => handleFieldChange('solutions', vals)}
                  placeholder="Select solutions..."
                />
              </div>
            </div>
          </div>
        )}

        {/* Footer Buttons matching Saniiro (Close, Save and Add New, Save) */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
          <button
            type="button"
            onClick={() => navigate('/complaints')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave('create_new')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save and Add New'}</span>
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#4d55f5] hover:bg-[#3d45e5] text-white rounded-lg text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
