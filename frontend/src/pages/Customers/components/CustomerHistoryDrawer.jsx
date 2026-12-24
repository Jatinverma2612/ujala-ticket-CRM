import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Phone,
  MapPin,
  Package,
  Download,
  PlusCircle,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import axiosClient from '../../../api/axiosClient';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { downloadJobSlipPdf } from '../../../utils/jobSlipPdf';

export default function CustomerHistoryDrawer({ customer, onClose }) {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const customerId = customer?.id || '';

  useEffect(() => {
    if (!customerId) {
      setComplaints([]);
      setError('');
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    axiosClient
      .get(`/customers/${customerId}/history`)
      .then((res) => {
        if (!cancelled) {
          setComplaints(res.data?.complaints || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || 'Failed to load complaint history.');
          setComplaints([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [customerId]);

  if (!customer) return null;

  const uniqueProducts = Array.from(
    new Map(
      complaints.map((c) => [
        `${c.itemName}::${c.serialNumber || 'NIL'}`,
        { itemName: c.itemName, serialNumber: c.serialNumber || 'NIL' },
      ])
    ).values()
  );

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex justify-end">
      <div className="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col">
        <div className="px-6 py-4 bg-[#5b189b] text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">{customer.name}</h3>
            <p className="text-xs text-white/80 font-mono flex items-center gap-1.5 mt-0.5">
              <Phone className="w-3.5 h-3.5" />
              <span>{customer.phone}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            aria-label="Close customer drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Address & Quick Book CTA */}
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-3">
            <div className="flex items-start gap-2 text-xs text-gray-700">
              <MapPin className="w-4 h-4 text-[#5b189b] flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-gray-900">
                  {customer.address}
                </div>
                <div className="text-gray-500 mt-0.5">
                  {[
                    customer.area,
                    customer.district,
                    customer.state,
                    customer.country,
                    customer.pincode,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </div>
              </div>
            </div>

            <Link
              to={`/complaints/new?phone=${encodeURIComponent(customer.phone)}`}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#4d55f5] hover:bg-[#3d45e5] text-white text-xs font-semibold rounded-lg transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Book New Complaint for This Customer</span>
            </Link>
          </div>

          {/* Associated Products */}
          <div>
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-[#5b189b]" />
              <span>Associated Products ({uniqueProducts.length})</span>
            </h4>
            {uniqueProducts.length === 0 ? (
              <p className="text-xs text-gray-400">
                No linked pump models recorded yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {uniqueProducts.map((prod, i) => (
                  <div
                    key={i}
                    className="px-3 py-1.5 rounded-lg bg-purple-50 border border-purple-200 text-xs"
                  >
                    <span className="font-bold text-[#5b189b]">
                      {prod.itemName}
                    </span>
                    <span className="text-gray-500 ml-1.5 font-mono">
                      SN: {prod.serialNumber}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Previous Complaint & Resolution History */}
          <div>
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5">
              Complaint &amp; Resolution History ({complaints.length})
            </h4>
            {loading ? (
              <div className="py-8 text-center text-xs text-gray-500 border border-dashed border-gray-200 rounded-xl">
                Loading complaint history...
              </div>
            ) : error ? (
              <div className="py-6 px-4 text-center text-xs text-rose-600 border border-rose-200 bg-rose-50 rounded-xl">
                {error}
              </div>
            ) : complaints.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-xl">
                No complaints registered for this customer.
              </div>
            ) : (
              <div className="space-y-3">
                {complaints.map((cmp) => (
                  <div
                    key={cmp.id}
                    className="p-3.5 rounded-xl border border-gray-200 bg-white space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/complaints/${cmp.id}/edit`}
                        className="font-mono text-xs font-bold text-[#4d55f5] hover:underline"
                      >
                        {cmp.ticketNumber}
                      </Link>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={cmp.status} />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await downloadJobSlipPdf(cmp);
                            } catch (error) {
                              toast.error(
                                error?.message || 'Failed to generate Job Slip PDF.'
                              );
                            }
                          }}
                          className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 cursor-pointer"
                          title="Download Job Slip"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-xs text-gray-600 space-y-0.5">
                      <div>
                        <span className="font-semibold">Date:</span>{' '}
                        {cmp.complaintDate} •{' '}
                        <span className="font-semibold">Item:</span>{' '}
                        {cmp.itemName}
                      </div>
                      {cmp.reasons?.length > 0 && (
                        <div>
                          <span className="font-semibold">Fault:</span>{' '}
                          {cmp.reasons.join(', ')}
                        </div>
                      )}
                      {cmp.solutions?.length > 0 && (
                        <div className="text-emerald-700">
                          <span className="font-semibold">Resolution:</span>{' '}
                          {cmp.solutions.join(', ')}
                        </div>
                      )}
                      <div>
                        <span className="font-semibold">Technician:</span>{' '}
                        {cmp.assignedTechnician || 'Unassigned'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
