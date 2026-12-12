import { Download, MessageCircle, WalletCards } from 'lucide-react';
import type { PaymentRecord, Person } from './types';
import type { Dictionary } from './translations';
import { courseLabel } from './translations';

interface PaymentsPanelProps {
  people: Person[];
  hasStudents: boolean;
  records: PaymentRecord[];
  month: string;
  onMonthChange: (month: string) => void;
  language: 'uz' | 'ru' | 'en';
  t: Dictionary;
  formatMoney: (amount: number) => string;
  onUpdate: (record: PaymentRecord) => void;
  onRemind: (person: Person, debt: number) => void;
  onExport: () => void;
}

export default function PaymentsPanel({
  people, hasStudents, records, month, language, t, formatMoney, onMonthChange, onUpdate, onRemind, onExport,
}: PaymentsPanelProps) {
  const recordFor = (id: string) => records.find((item) => item.personId === id && item.month === month);

  const update = (person: Person, changes: Partial<PaymentRecord>) => {
    const previous = recordFor(person.id);
    onUpdate({
      personId: person.id,
      month,
      totalFee: previous?.totalFee ?? 0,
      paidAmount: previous?.paidAmount ?? 0,
      paymentDate: previous?.paymentDate ?? '',
      ...changes,
    });
  };

  return (
    <section className="panel-card surface-card">
      <div className="panel-heading">
        <div><span className="eyebrow">{t.month}</span><h2>{t.paymentOverview}</h2></div>
        <div className="panel-tools">
          <label className="date-picker"><WalletCards size={15} /><input type="month" value={month} onChange={(event) => onMonthChange(event.target.value)} aria-label={t.month} /></label>
          <button type="button" className="button button-outline" onClick={onExport}><Download size={15} />{t.exportCsv}</button>
        </div>
      </div>
      <div className="table-scroll">
        <table className="data-table payment-table">
          <thead><tr><th>{t.name}</th><th>{t.course}</th><th>{t.fee}</th><th>{t.paidAmount}</th><th>{t.debt}</th><th>{t.status}</th><th>{t.paymentDate}</th><th>{t.actions}</th></tr></thead>
          <tbody>
            {people.length === 0 && <tr><td className="empty-cell" colSpan={8}><div className="table-empty-state">{hasStudents ? t.noResults : t.emptyPayments}</div></td></tr>}
            {people.map((person) => {
              const payment = recordFor(person.id) ?? { personId: person.id, month, totalFee: 0, paidAmount: 0, paymentDate: '' };
              const debt = Math.max(0, payment.totalFee - payment.paidAmount);
              const status = payment.totalFee > 0 && debt === 0 ? 'paid' : payment.paidAmount > 0 ? 'partial' : 'unpaid';
              const statusLabel = status === 'paid' ? t.paid : status === 'partial' ? t.partial : t.unpaid;
              return (
                <tr key={person.id}>
                  <td><div className="person-cell"><span className="person-avatar">{person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span>{person.name}</span></div></td>
                  <td><span className="course-chip">{courseLabel(person.course, language)}</span></td>
                  <td><input className="amount-input" aria-label={`${t.fee}: ${person.name}`} type="number" min="0" step="50000" value={payment.totalFee} onChange={(e) => update(person, { totalFee: Number(e.target.value) })} /></td>
                  <td><input className="amount-input" aria-label={`${t.paidAmount}: ${person.name}`} type="number" min="0" max={payment.totalFee} step="50000" value={payment.paidAmount} onChange={(e) => update(person, { paidAmount: Math.min(payment.totalFee, Math.max(0, Number(e.target.value))) })} /></td>
                  <td className={debt > 0 ? 'debt-value' : 'paid-value'}>{formatMoney(debt)}</td>
                  <td><span className={`status-pill status-${status}`}>{statusLabel}</span></td>
                  <td><input className="date-input" aria-label={`${t.paymentDate}: ${person.name}`} type="date" value={payment.paymentDate} onChange={(e) => update(person, { paymentDate: e.target.value })} /></td>
                  <td>{debt > 0 ? <button className="remind-button" type="button" onClick={() => onRemind(person, debt)}><MessageCircle size={14} />{t.remind}</button> : <span className="muted-dash">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
