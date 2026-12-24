import { useEffect, useState } from 'react';
import { X, Save } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { useCrmData } from '../../../context/CrmDataContext';
import SearchableSelect from '../../../components/common/SearchableSelect';
import MultiSelectDropdown from '../../../components/common/MultiSelectDropdown';

export default function AdditionalOptionsDrawer({
  complaint,
  onClose,
  onSaved,
}) {
  const { user, hasPermission } = useAuth();
  const {
    serviceStations,
    reasons,
    technicians,
    purchasePlaces,
    solutions,
    updateComplaint,
  } = useCrmData();

  const [form, setForm] = useState({
    status: 'OPEN',
    serviceStationCode: '001',
    reasons: [],
    assignedTechnician: '',
    purchaseFrom: '',
    solutions: [],
    solutionDate: '',
    chargeType: 'FOC',
    chargeAmount: 0,
    remarks: '',
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (complaint) {
      setForm({
        status: complaint.status || 'OPEN',
        serviceStationCode: complaint.serviceStationCode || '001',
        reasons: complaint.reasons || [],
        assignedTechnician: complaint.assignedTechnician || '',
        purchaseFrom: complaint.purchaseFrom || '',
        solutions: complaint.solutions || [],
        solutionDate:
          complaint.solutionDate ||
          (complaint.status === 'CLOSED'
            ? new Date().toISOString().slice(0, 10)
            : ''),
        chargeType: complaint.chargeType || 'FOC',
        chargeAmount: Number(complaint.chargeAmount || 0),
        remarks: complaint.remarks || '',
      });
    }
  }, [complaint]);

  if (!complaint) return null;

  const canCloseOrReopen = hasPermission('complaints:close');
  const isResolving =
    form.status === 'CLOSED' || form.status === 'IN_PROGRESS';

  const handleStatusChange = (nextStatus) => {
    if (
      (nextStatus === 'CLOSED' || nextStatus === 'RE_OPEN') &&
      !canCloseOrReopen
    ) {
      toast.error('Your role is not authorized to Close or Re-Open tickets.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      status: nextStatus,
      solutionDate:
        nextStatus === 'CLOSED' && !prev.solutionDate
          ? new Date().toISOString().slice(0, 10)
          : prev.solutionDate,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      const station = serviceStations.find(
        (s) => s.code === form.serviceStationCode
      );
      await updateComplaint(
        complaint.id,
        {
          ...form,
          serviceStationName: station?.name || complaint.serviceStationName,
        },
        user?.name || 'Admin'
      );
      toast.success(`Updated ${complaint.ticketNumber}`);
      if (onSaved) onSaved();
      onClose();
    } catch (error) {
      toast.error(error?.message || 'Failed to update complaint.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex justify-end">
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-[#5b189b] text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Additional Option&apos;s</h3>
            <p className="text-xs text-white/80 font-mono">
              {complaint.ticketNumber} • {complaint.customerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            >
              <option value="OPEN">Open</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="CLOSED">Closed</option>
              <option value="RE_OPEN">Re-Open</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Service Station
            </label>
            <SearchableSelect
              options={serviceStations
                .filter(
                  (s) =>
                    s.active !== false || s.code === form.serviceStationCode
                )
                .map((s) => ({
                  value: s.code,
                  label: `${s.name} [${s.code}]`,
                }))}
              value={form.serviceStationCode}
              onChange={(val) =>
                setForm((prev) => ({ ...prev, serviceStationCode: val }))
              }
              allowClear={false}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Reason (Multi-Select)
            </label>
            <MultiSelectDropdown
              options={reasons
                .filter(
                  (r) => r.active !== false || form.reasons.includes(r.name)
                )
                .map((r) => ({
                  value: r.name,
                  label: r.name,
                  sublabel: r.code,
                }))}
              values={form.reasons}
              onChange={(vals) => setForm((prev) => ({ ...prev, reasons: vals }))}
              placeholder="Select Multiple"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Technician
            </label>
            <SearchableSelect
              options={technicians
                .filter(
                  (t) =>
                    t.active !== false || t.name === form.assignedTechnician
                )
                .map((t) => ({
                  value: t.name,
                  label: t.name,
                  sublabel: `Stn ${t.stationCode}`,
                }))}
              value={form.assignedTechnician}
              onChange={(val) =>
                setForm((prev) => ({ ...prev, assignedTechnician: val }))
              }
              placeholder="Select Technician"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Purchase From
            </label>
            <SearchableSelect
              options={purchasePlaces
                .filter(
                  (p) => p.active !== false || p.name === form.purchaseFrom
                )
                .map((p) => ({
                  value: p.name,
                  label: p.name,
                  sublabel: p.code,
                }))}
              value={form.purchaseFrom}
              onChange={(val) =>
                setForm((prev) => ({ ...prev, purchaseFrom: val }))
              }
              placeholder="Select Store"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Solution (Multi-Select)
            </label>
            <MultiSelectDropdown
              options={solutions
                .filter(
                  (s) => s.active !== false || form.solutions.includes(s.name)
                )
                .map((s) => ({
                  value: s.name,
                  label: s.name,
                  sublabel: s.code,
                }))}
              values={form.solutions}
              onChange={(vals) =>
                setForm((prev) => ({ ...prev, solutions: vals }))
              }
              placeholder="Select Multiple"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Solution Date
            </label>
            <input
              type="date"
              disabled={!isResolving}
              value={form.solutionDate}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, solutionDate: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Charge Type
              </label>
              <select
                value={form.chargeType}
                onChange={(e) => {
                  const next = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    chargeType: next,
                    chargeAmount: next === 'FOC' ? 0 : prev.chargeAmount,
                  }));
                }}
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              >
                <option value="FOC">FOC</option>
                <option value="ON_CHARGE">On Charge</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Charge Amount
              </label>
              <input
                type="number"
                min="0"
                disabled={form.chargeType !== 'ON_CHARGE'}
                value={form.chargeAmount}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    chargeAmount: Number(e.target.value),
                  }))
                }
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Your Remarks
            </label>
            <textarea
              rows={3}
              value={form.remarks}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, remarks: e.target.value }))
              }
              placeholder="Remarks (Optional)"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#4d55f5] hover:bg-[#3d45e5] text-white rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
