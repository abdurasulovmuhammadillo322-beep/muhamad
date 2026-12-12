import { CalendarDays, Check, Clock3, Download, LogOut, UserRound } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus, Person } from './types';
import type { Dictionary } from './translations';
import { courseLabel } from './translations';

interface AttendancePanelProps {
  people: Person[];
  hasStudents: boolean;
  records: AttendanceRecord[];
  selectedDate: string;
  language: 'uz' | 'ru' | 'en';
  t: Dictionary;
  onDateChange: (date: string) => void;
  onUpdate: (record: AttendanceRecord) => void;
  onExport: () => void;
}

const statusClass: Record<AttendanceStatus, string> = {
  present: 'status-present',
  late: 'status-late',
  absent: 'status-absent',
};

export default function AttendancePanel({
  people, hasStudents, records, selectedDate, language, t, onDateChange, onUpdate, onExport,
}: AttendancePanelProps) {
  const recordFor = (id: string) => records.find((item) => item.personId === id && item.date === selectedDate);
  const labels: Record<AttendanceStatus, string> = {
    present: t.present,
    absent: t.absent,
    late: t.late,
  };

  const setStatus = (person: Person, status: AttendanceStatus) => {
    const previous = recordFor(person.id);
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    onUpdate({
      personId: person.id,
      date: selectedDate,
      status,
      checkIn: previous?.checkIn || (status === 'present' || status === 'late' ? time : ''),
      checkOut: previous?.checkOut ?? '',
    });
  };

  const markCheckout = (person: Person) => {
    const previous = recordFor(person.id);
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    onUpdate({
      personId: person.id,
      date: selectedDate,
      status: previous?.status ?? 'absent',
      checkIn: previous?.checkIn ?? '',
      checkOut: time,
    });
  };

  const updateTime = (person: Person, field: 'checkIn' | 'checkOut', value: string) => {
    const previous = recordFor(person.id);
    onUpdate({
      personId: person.id,
      date: selectedDate,
      status: previous?.status ?? 'absent',
      checkIn: field === 'checkIn' ? value : previous?.checkIn ?? '',
      checkOut: field === 'checkOut' ? value : previous?.checkOut ?? '',
    });
  };

  return (
    <section className="panel-card surface-card">
      <div className="panel-heading">
        <div><span className="eyebrow">{t.today}</span><h2>{t.attendanceOverview}</h2></div>
        <div className="panel-tools">
          <label className="date-picker"><CalendarDays size={15} /><input type="date" value={selectedDate} onChange={(e) => onDateChange(e.target.value)} aria-label={t.date} /></label>
          <button type="button" className="button button-outline" onClick={onExport}><Download size={15} />{t.exportCsv}</button>
        </div>
      </div>
      <div className="table-scroll">
        <table className="data-table attendance-table">
          <thead><tr>
            <th>{t.name}</th><th>{t.course}</th><th>{t.status}</th><th>{t.checkIn}</th><th>{t.checkOut}</th>
          </tr></thead>
          <tbody>
            {people.length === 0 && <tr><td className="empty-cell" colSpan={5}><div className="table-empty-state">{hasStudents ? t.noResults : t.emptyAttendance}</div></td></tr>}
            {people.map((person) => {
              const record = recordFor(person.id);
              const status = record?.status ?? 'absent';
              return (
                <tr key={person.id}>
                  <td><div className="person-cell"><span className="person-avatar">{person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span>{person.name}</span></div></td>
                  <td><span className="course-chip">{courseLabel(person.course, language)}</span></td>
                  <td><div className="attendance-actions">
                    {(['present', 'late', 'absent'] as AttendanceStatus[]).map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-label={`${person.name}: ${labels[value]}`}
                        title={labels[value]}
                        className={`attendance-toggle ${status === value ? `${statusClass[value]} active` : ''}`}
                        onClick={() => setStatus(person, value)}
                      >{value === 'present' ? <Check size={13} /> : value === 'late' ? <Clock3 size={13} /> : <UserRound size={13} />}</button>
                    ))}
                    <span className={`status-pill ${statusClass[status]}`}>{labels[status]}</span>
                  </div></td>
                  <td><input aria-label={`${t.checkIn}: ${person.name}`} className="time-input" type="time" value={record?.checkIn ?? ''} onChange={(e) => updateTime(person, 'checkIn', e.target.value)} /></td>
                  <td><div className="checkout-cell"><input aria-label={`${t.checkOut}: ${person.name}`} className="time-input" type="time" value={record?.checkOut ?? ''} onChange={(e) => updateTime(person, 'checkOut', e.target.value)} /><button type="button" className="timestamp-button" aria-label={`${t.checkOut}: ${person.name}`} title={t.checkOut} onClick={() => markCheckout(person)}><LogOut size={13} /></button></div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
