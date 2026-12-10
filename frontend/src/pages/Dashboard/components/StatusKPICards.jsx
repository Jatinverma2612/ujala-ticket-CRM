import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Clock,
  Settings,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';

/**
 * Matches ujala-management-system's ProgressOverviewCards UI
 * while displaying the 4 core complaint lifecycle KPIs from Saniiro.
 */
export default function StatusKPICards({ counts }) {
  const statusCards = [
    {
      title: 'Open',
      subtitle: 'Newly Reported',
      count: counts.open,
      icon: PlusCircle,
      bg: '#7C3AED',
      to: '/complaints?status=OPEN',
    },
    {
      title: 'Pending',
      subtitle: 'Awaiting Assignment',
      count: counts.pending,
      icon: Clock,
      bg: '#F59E0B',
      to: '/complaints?status=PENDING',
    },
    {
      title: 'In Progress',
      subtitle: 'Being Resolved',
      count: counts.inProgress,
      icon: Settings,
      bg: '#0EA5E9',
      to: '/complaints?status=IN_PROGRESS',
    },
    {
      title: 'Closed',
      subtitle: 'Successfully Resolved',
      count: counts.closed,
      icon: CheckCircle2,
      bg: '#10B981',
      to: '/complaints?status=CLOSED',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {statusCards.map((card) => {
        const Icon = card.icon;
        return (
          <Link
            key={card.title}
            to={card.to}
            className="group block transition-all duration-200 hover:-translate-y-0.5"
          >
            <div
              className="rounded-2xl p-4 text-white shadow-sm flex flex-col justify-between min-h-[135px]"
              style={{ background: card.bg }}
            >
              <div className="flex items-start justify-between">
                <div className="bg-white/20 backdrop-blur-xs p-2.5 rounded-xl inline-flex items-center justify-center text-white">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <ArrowUpRight className="w-4 h-4 text-white/80" />
                </div>
              </div>

              <div className="mt-3">
                <h3 className="text-xs font-semibold text-white/90 uppercase tracking-wide">
                  {card.title}
                </h3>
                <p className="text-2xl font-bold tracking-tight text-white my-0.5">
                  {Number(card.count || 0).toLocaleString('en-IN')}
                </p>
                <div className="text-[11px] font-medium text-white/85">
                  {card.subtitle}
                </div>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
