import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export function UnauthorizedView() {
  return (
    <div className="bg-white rounded-2xl p-10 border border-gray-100 shadow-xs text-center max-w-lg mx-auto mt-10">
      <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <h2 className="text-xl font-bold text-gray-900">Access Restricted</h2>
      <p className="text-sm text-gray-500 mt-1 mb-5">
        Your current role does not have permission to open this module.
      </p>
      <Link
        to="/"
        className="inline-flex items-center px-4 py-2 bg-[#4d55f5] hover:bg-[#3d45e5] text-white text-sm font-semibold rounded-lg"
      >
        Go to Dashboard
      </Link>
    </div>
  );
}
