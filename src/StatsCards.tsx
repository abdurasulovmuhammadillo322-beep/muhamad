import { BadgeDollarSign, GraduationCap, UserRoundCheck, Wallet } from 'lucide-react';
import type { Dictionary } from './translations';

interface StatsCardsProps {
  t: Dictionary;
  students: number;
  attendanceRate: number;
  revenue: number;
  debt: number;
  formatMoney: (amount: number) => string;
}

export default function StatsCards({
  t, students, attendanceRate, revenue, debt, formatMoney,
}: StatsCardsProps) {
  const cards = [
    { title: t.totalStudents, value: students.toString(), icon: GraduationCap, color: 'violet' },
    { title: t.attendanceRate, value: `${attendanceRate}%`, icon: UserRoundCheck, color: 'mint' },
    { title: t.monthlyRevenue, value: formatMoney(revenue), icon: BadgeDollarSign, color: 'blue' },
    { title: t.pendingDebt, value: formatMoney(debt), icon: Wallet, color: 'peach' },
  ];

  return (
    <section className="stats-grid" aria-label={t.dashboard}>
      {cards.map(({ title, value, icon: Icon, color }) => (
        <article className="stat-card surface-card" key={title}>
          <div className="stat-top">
            <span className={`stat-icon ${color}`}><Icon size={19} /></span>
          </div>
          <p className="stat-title">{title}</p>
          <p className={`stat-value ${value.length > 12 ? 'compact' : ''}`}>{value}</p>
        </article>
      ))}
    </section>
  );
}
