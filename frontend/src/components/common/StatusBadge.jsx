const STATUS_STYLES = {
  OPEN: {
    label: 'OPEN',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  PENDING: {
    label: 'PENDING',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  IN_PROGRESS: {
    label: 'IN PROGRESS',
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  CLOSED: {
    label: 'CLOSED',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  RE_OPEN: {
    label: 'RE-OPEN',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  UPDATED: {
    label: 'UPDATED',
    classes: 'bg-gray-100 text-gray-700 border-gray-200',
  },
};

const PRIORITY_STYLES = {
  LOW: 'bg-gray-100 text-gray-600 border-gray-200',
  MEDIUM: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  URGENT: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function StatusBadge({ status }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.OPEN;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${cfg.classes}`}
    >
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const key = priority || 'MEDIUM';
  const classes = PRIORITY_STYLES[key] || PRIORITY_STYLES.MEDIUM;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${classes}`}
    >
      {key}
    </span>
  );
}
