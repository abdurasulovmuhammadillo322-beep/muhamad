import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Download,
  FileUp,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Users,
  WalletCards,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import AttendancePanel from './AttendancePanel';
import LanguageSwitcher from './LanguageSwitcher';
import PaymentsPanel from './PaymentsPanel';
import StatsCards from './StatsCards';
import ThemeSwitcher from './ThemeSwitcher';
import TodoPanel from './TodoPanel';
import UserModal from './UserModal';
import { courseLabel, reminderMessage, tFor } from './translations';
import type {
  Accent,
  AppData,
  AttendanceRecord,
  AttendanceStatus,
  Language,
  PaymentRecord,
  Person,
  ThemeMode,
  TodoItem,
} from './types';
import './styles.css';

type View = 'overview' | 'attendance' | 'payments' | 'people' | 'tasks';
type ToastTone = 'success' | 'error';
type ToastState = { id: number; message: string; tone: ToastTone };

const STORAGE_KEY = 'bilim-center-data-v3';
const LEGACY_STORAGE_KEYS = ['bilim-center-data-v1', 'bilim-center-data-v2'];
const EMPTY_DATA: AppData = { people: [], attendance: [], payments: [], todos: [] };
const LANGUAGES: readonly Language[] = ['uz', 'ru', 'en'];
const THEMES: readonly ThemeMode[] = ['morning', 'day', 'night'];
const ACCENTS: readonly Accent[] = ['indigo', 'emerald', 'amber', 'rose'];

const localDate = (date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const emptyData = (): AppData => ({
  people: [],
  attendance: [],
  payments: [],
  todos: [],
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isPerson(value: unknown): value is Person {
  if (!isRecord(value)) return false;
  return isString(value.id)
    && isString(value.name)
    && isString(value.phone)
    && isString(value.course)
    && isString(value.group)
    && isString(value.enrollmentDate)
    && (value.role === 'student' || value.role === 'teacher');
}

function isAttendanceRecord(value: unknown): value is AttendanceRecord {
  if (!isRecord(value)) return false;
  return isString(value.personId)
    && isString(value.date)
    && isString(value.checkIn)
    && isString(value.checkOut)
    && (value.status === 'present' || value.status === 'absent' || value.status === 'late');
}

function isPaymentRecord(value: unknown): value is PaymentRecord {
  if (!isRecord(value)) return false;
  return isString(value.personId)
    && isString(value.month)
    && typeof value.totalFee === 'number'
    && Number.isFinite(value.totalFee)
    && typeof value.paidAmount === 'number'
    && Number.isFinite(value.paidAmount)
    && isString(value.paymentDate);
}

function isTodoItem(value: unknown): value is TodoItem {
  if (!isRecord(value)) return false;
  return isString(value.id)
    && isString(value.title)
    && isString(value.deadline)
    && typeof value.completed === 'boolean'
    && (value.priority === 'high' || value.priority === 'medium' || value.priority === 'low');
}

function isAppData(value: unknown): value is AppData {
  if (!isRecord(value)) return false;
  return Array.isArray(value.people)
    && value.people.every(isPerson)
    && Array.isArray(value.attendance)
    && value.attendance.every(isAttendanceRecord)
    && Array.isArray(value.payments)
    && value.payments.every(isPaymentRecord)
    && Array.isArray(value.todos)
    && value.todos.every(isTodoItem);
}

function readData(): AppData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    for (const key of LEGACY_STORAGE_KEYS) localStorage.removeItem(key);
    if (!saved) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(EMPTY_DATA));
      return emptyData();
    }

    const parsed: unknown = JSON.parse(saved);
    if (isAppData(parsed)) return parsed;
    console.warn('Saved dashboard data is invalid; starting with empty records.');
  } catch (error) {
    console.warn('Dashboard data could not be loaded; starting with empty records.', error);
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(EMPTY_DATA));
  } catch (error) {
    console.error('Could not initialize dashboard storage.', error);
  }
  return emptyData();
}

function readPreference<T extends string>(
  key: string,
  allowedValues: readonly T[],
  fallback: T,
): T {
  try {
    const saved = localStorage.getItem(key);
    return saved && allowedValues.includes(saved as T) ? (saved as T) : fallback;
  } catch {
    return fallback;
  }
}

function formatCurrency(amount: number, language: Language): string {
  const locale = language === 'uz' ? 'uz-UZ' : language === 'ru' ? 'ru-RU' : 'en-US';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount);
}

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function downloadFile(filename: string, content: BlobPart, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function currentStatusLabel(
  status: AttendanceStatus,
  labels: Record<AttendanceStatus, string>,
): string {
  return labels[status];
}

export default function App() {
  const [data, setData] = useState<AppData>(readData);
  const [language, setLanguage] = useState<Language>(() => readPreference('bilim-language', LANGUAGES, 'uz'));
  const [theme, setTheme] = useState<ThemeMode>(() => readPreference('bilim-theme', THEMES, 'day'));
  const [accent, setAccent] = useState<Accent>(() => readPreference('bilim-accent', ACCENTS, 'indigo'));
  const [activeView, setActiveView] = useState<View>('overview');
  const [query, setQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState('');
  const [selectedDate, setSelectedDate] = useState(localDate);
  const [month, setMonth] = useState(() => localDate().slice(0, 7));
  const [modalPerson, setModalPerson] = useState<Person | null | undefined>(undefined);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<number | null>(null);
  const t = tFor(language);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
  }, []);

  const notify = (message: string, tone: ToastTone = 'success') => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, tone });
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 3000);
  };

  const persistData = (next: AppData): boolean => {
    setData(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return true;
    } catch (error) {
      console.error('Could not persist dashboard data.', error);
      const message = language === 'uz'
        ? 'Ma’lumotni saqlab bo‘lmadi'
        : language === 'ru'
          ? 'Не удалось сохранить данные'
          : 'Could not save data';
      notify(message, 'error');
      return false;
    }
  };

  const updatePreference = <T extends string>(
    key: string,
    value: T,
    setter: (next: T) => void,
  ) => {
    setter(value);
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.error(`Could not save preference "${key}".`, error);
      const message = language === 'uz'
        ? 'Sozlamani saqlab bo‘lmadi'
        : language === 'ru'
          ? 'Не удалось сохранить настройку'
          : 'Could not save preference';
      notify(message, 'error');
    }
  };

  const students = data.people.filter((person) => person.role === 'student');
  const todaysStudentAttendance = data.attendance.filter(
    (record) => record.date === localDate()
      && students.some((person) => person.id === record.personId),
  );
  const arrivedCount = todaysStudentAttendance.filter(
    (record) => record.status === 'present' || record.status === 'late',
  ).length;
  const attendanceRate = students.length === 0
    ? 0
    : Math.round((arrivedCount / students.length) * 100);
  const monthlyPayments = data.payments.filter((record) => record.month === month);
  const revenue = monthlyPayments.reduce((sum, record) => sum + record.paidAmount, 0);
  const pendingDebt = monthlyPayments.reduce(
    (sum, record) => sum + Math.max(0, record.totalFee - record.paidAmount),
    0,
  );

  const filteredPeople = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return data.people.filter((person) => {
      if (normalizedQuery
        && !`${person.name} ${person.phone}`.toLocaleLowerCase().includes(normalizedQuery)) {
        return false;
      }
      if (courseFilter && person.course !== courseFilter) return false;
      if (roleFilter && person.role !== roleFilter) return false;

      if (paymentFilter) {
        if (person.role !== 'student') return false;
        const payment = data.payments.find(
          (item) => item.personId === person.id && item.month === month,
        );
        const status = !payment || payment.paidAmount === 0
          ? 'unpaid'
          : payment.totalFee > 0 && payment.paidAmount >= payment.totalFee
            ? 'paid'
            : 'partial';
        if (status !== paymentFilter) return false;
      }

      if (attendanceFilter) {
        if (person.role !== 'student') return false;
        const attendance = data.attendance.find(
          (item) => item.personId === person.id && item.date === selectedDate,
        );
        if ((attendance?.status ?? 'absent') !== attendanceFilter) return false;
      }
      return true;
    });
  }, [
    attendanceFilter,
    courseFilter,
    data,
    month,
    paymentFilter,
    query,
    roleFilter,
    selectedDate,
  ]);

  const savePerson = (person: Person) => {
    const exists = data.people.some((item) => item.id === person.id);
    const people = exists
      ? data.people.map((item) => (item.id === person.id ? person : item))
      : [person, ...data.people];
    if (persistData({ ...data, people })) {
      setModalPerson(undefined);
      notify(t.recordSaved);
    }
  };

  const deletePerson = (person: Person) => {
    if (!window.confirm(t.confirmDelete)) return;
    const next: AppData = {
      ...data,
      people: data.people.filter((item) => item.id !== person.id),
      attendance: data.attendance.filter((item) => item.personId !== person.id),
      payments: data.payments.filter((item) => item.personId !== person.id),
    };
    if (persistData(next)) notify(t.recordDeleted);
  };

  const updateAttendance = (record: AttendanceRecord) => {
    const attendance = data.attendance.filter(
      (item) => !(item.personId === record.personId && item.date === record.date),
    );
    if (persistData({ ...data, attendance: [...attendance, record] })) {
      notify(t.recordSaved);
    }
  };

  const updatePayment = (record: PaymentRecord) => {
    const payments = data.payments.filter(
      (item) => !(item.personId === record.personId && item.month === record.month),
    );
    if (persistData({ ...data, payments: [...payments, record] })) {
      notify(t.recordSaved);
    }
  };

  const addTodo = (todo: TodoItem) => {
    if (persistData({ ...data, todos: [todo, ...data.todos] })) {
      notify(t.recordSaved);
    }
  };

  const updateTodo = (id: string, change: Partial<TodoItem>) => {
    const todos = data.todos.map((todo) => (
      todo.id === id ? { ...todo, ...change } : todo
    ));
    if (persistData({ ...data, todos })) notify(t.recordSaved);
  };

  const deleteTodo = (id: string) => {
    const todos = data.todos.filter((todo) => todo.id !== id);
    if (persistData({ ...data, todos })) notify(t.recordDeleted);
  };

  const exportCsv = (kind: 'attendance' | 'payments') => {
    const people = filteredPeople.filter((person) => person.role === 'student');
    const rows: (string | number)[][] = kind === 'attendance'
      ? [
        [t.name, t.phone, t.course, t.group, t.date, t.status, t.checkIn, t.checkOut],
        ...people.map((person) => {
          const record = data.attendance.find(
            (item) => item.personId === person.id && item.date === selectedDate,
          );
          const status = record?.status ?? 'absent';
          const statusLabels: Record<AttendanceStatus, string> = {
            present: t.present,
            absent: t.absent,
            late: t.late,
          };
          return [
            person.name,
            person.phone,
            courseLabel(person.course, language),
            person.group,
            selectedDate,
            currentStatusLabel(status, statusLabels),
            record?.checkIn ?? '',
            record?.checkOut ?? '',
          ];
        }),
      ]
      : [
        [t.name, t.phone, t.course, t.fee, t.paidAmount, t.debt, t.status, t.paymentDate],
        ...people.map((person) => {
          const record = data.payments.find(
            (item) => item.personId === person.id && item.month === month,
          );
          const fee = record?.totalFee ?? 0;
          const paid = record?.paidAmount ?? 0;
          const status = fee > 0 && paid >= fee ? t.paid : paid > 0 ? t.partial : t.unpaid;
          return [
            person.name,
            person.phone,
            courseLabel(person.course, language),
            fee,
            paid,
            Math.max(0, fee - paid),
            status,
            record?.paymentDate ?? '',
          ];
        }),
      ];

    const content = `\uFEFF${rows.map((row) => row.map(csvCell).join(';')).join('\r\n')}`;
    downloadFile(
      `bilim-${kind}-${kind === 'attendance' ? selectedDate : month}.csv`,
      content,
      'text/csv;charset=utf-8',
    );
    notify(t.csvExported);
  };

  const exportBackup = () => {
    downloadFile(
      `bilim-backup-${localDate()}.json`,
      JSON.stringify(data, null, 2),
      'application/json',
    );
    notify(t.backupExported);
  };

  const importBackup = async (file?: File) => {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!isAppData(parsed)) throw new Error('Invalid backup format');
      if (persistData(parsed)) notify(t.backupImported);
    } catch (error) {
      console.error('Could not import dashboard backup.', error);
      const message = language === 'uz'
        ? 'Zaxira nusxasini o‘qib bo‘lmadi'
        : language === 'ru'
          ? 'Не удалось прочитать резервную копию'
          : 'Could not read the backup file';
      notify(message, 'error');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const sendReminder = async (person: Person, debt: number) => {
    try {
      await navigator.clipboard.writeText(
        reminderMessage(language, person.name, formatCurrency(debt, language)),
      );
      notify(t.reminderCopied);
    } catch (error) {
      console.error('Could not copy payment reminder.', error);
      const message = language === 'uz'
        ? 'Bu brauzerda nusxalashga ruxsat yo‘q'
        : language === 'ru'
          ? 'Буфер обмена недоступен'
          : 'Clipboard access is unavailable';
      notify(message, 'error');
    }
  };

  const navItems: { key: View; label: string; icon: LucideIcon }[] = [
    { key: 'overview', label: t.overview, icon: LayoutDashboard },
    { key: 'attendance', label: t.attendance, icon: CalendarDays },
    { key: 'payments', label: t.payments, icon: WalletCards },
    { key: 'people', label: t.people, icon: Users },
    { key: 'tasks', label: t.tasks, icon: Check },
  ];

  const formatMoney = (amount: number) => {
    const currency = language === 'uz' ? 'so‘m' : language === 'ru' ? 'сум' : 'UZS';
    return `${formatCurrency(amount, language)} ${currency}`;
  };

  const selectView = (view: View) => {
    setActiveView(view);
    setMobileOpen(false);
  };

  const renderFilters = () => (
    <div className="filter-toolbar">
      <label className="search-field">
        <Search size={16} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.search}
        />
      </label>
      <select aria-label={t.course} value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}>
        <option value="">{t.allCourses}</option>
        <option value="Frontend">Frontend</option>
        <option value="English">{t.courseEnglish}</option>
        <option value="Math">{t.courseMath}</option>
        <option value="Design">{t.courseDesign}</option>
      </select>
      <select aria-label={t.role} value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
        <option value="">{t.allRoles}</option>
        <option value="student">{t.roleStudent}</option>
        <option value="teacher">{t.roleTeacher}</option>
      </select>
      <select aria-label={t.payments} value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)}>
        <option value="">{t.allStatuses}</option>
        <option value="paid">{t.paid}</option>
        <option value="unpaid">{t.unpaid}</option>
        <option value="partial">{t.partial}</option>
      </select>
      <select
        aria-label={t.attendance}
        value={attendanceFilter}
        onChange={(event) => setAttendanceFilter(event.target.value)}
      >
        <option value="">{t.markAttendance}</option>
        <option value="present">{t.present}</option>
        <option value="absent">{t.absent}</option>
        <option value="late">{t.late}</option>
      </select>
    </div>
  );

  const peopleTable = () => (
    <section className="panel-card surface-card people-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">{t.subtitle}</span>
          <h2>{t.people}</h2>
        </div>
        <button type="button" className="button button-primary" onClick={() => setModalPerson(null)}>
          <Plus size={16} />
          {t.addPerson}
        </button>
      </div>
      {renderFilters()}
      {data.people.length === 0 ? (
        <div className="empty-state">
          <Users size={20} />
          <p>{t.emptyPeople}</p>
          <button type="button" className="button button-outline" onClick={() => setModalPerson(null)}>
            {t.addPerson}
          </button>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t.name}</th>
                <th>{t.phone}</th>
                <th>{t.course}</th>
                <th>{t.group}</th>
                <th>{t.role}</th>
                <th>{t.enrollmentDate}</th>
                <th>{t.actions}</th>
              </tr>
            </thead>
            <tbody>
              {filteredPeople.length === 0 && (
                <tr><td className="empty-cell" colSpan={7}>{t.noResults}</td></tr>
              )}
              {filteredPeople.map((person) => (
                <tr key={person.id}>
                  <td>
                    <div className="person-cell">
                      <span className="person-avatar">
                        {person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                      </span>
                      <span>{person.name}</span>
                    </div>
                  </td>
                  <td className="muted-cell">{person.phone}</td>
                  <td><span className="course-chip">{courseLabel(person.course, language)}</span></td>
                  <td>{person.group}</td>
                  <td>
                    <span className={`role-label role-${person.role}`}>
                      {person.role === 'student' ? t.roleStudent : t.roleTeacher}
                    </span>
                  </td>
                  <td>{person.enrollmentDate}</td>
                  <td>
                    <div className="row-actions">
                      <button type="button" onClick={() => setModalPerson(person)}>{t.edit}</button>
                      <button
                        type="button"
                        className="delete-action"
                        onClick={() => deletePerson(person)}
                      >
                        {t.delete}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  return (
    <div className={`app-shell theme-${theme} accent-${accent}`}>
      {mobileOpen && (
        <button
          type="button"
          className="drawer-scrim"
          aria-label={t.cancel}
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'drawer-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><BookOpen size={19} /></div>
          <div><strong>{t.brand}</strong><span>{t.subtitle}</span></div>
          <button
            type="button"
            className="drawer-close"
            onClick={() => setMobileOpen(false)}
            aria-label={t.cancel}
          >
            <X size={18} />
          </button>
        </div>
        <div className="workspace-switch">
          <span className="workspace-symbol">B</span>
          <div>
            <strong>Bilim Academy</strong>
            <small>
              {language === 'uz'
                ? 'Admin paneli'
                : language === 'ru'
                  ? 'Панель администратора'
                  : 'Admin workspace'}
            </small>
          </div>
          <ChevronDown size={15} />
        </div>
        <div className="nav-caption">{t.dashboard}</div>
        <nav className="side-nav" aria-label={t.dashboard}>
          {navItems.map(({ key, label, icon: Icon }) => (
            <button
              type="button"
              key={key}
              className={`nav-item ${activeView === key ? 'active' : ''}`}
              onClick={() => selectView(key)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {key === 'tasks' && (
                <span className="nav-count">
                  {data.todos.filter((todo) => !todo.completed).length}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button
            type="button"
            className="nav-item sidebar-settings"
            onClick={exportBackup}
          >
            <Settings2 size={17} />
            <span>{t.backup}</span>
          </button>
          <div className="profile-row">
            <span className="profile-avatar">A</span>
            <div><strong>{t.adminName}</strong><small>admin@bilim.uz</small></div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label={t.dashboard}
            >
              <Menu size={21} />
            </button>
            <div className="breadcrumb">
              <span>{t.brand}</span>
              <span className="breadcrumb-slash">/</span>
              <strong>{navItems.find((item) => item.key === activeView)?.label}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <label className="global-search">
              <Search size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} />
              <kbd>⌘ K</kbd>
            </label>
            <LanguageSwitcher
              language={language}
              onChange={(value) => updatePreference('bilim-language', value, setLanguage)}
            />
            <ThemeSwitcher
              mode={theme}
              accent={accent}
              t={t}
              onModeChange={(value) => updatePreference('bilim-theme', value, setTheme)}
              onAccentChange={(value) => updatePreference('bilim-accent', value, setAccent)}
            />
          </div>
        </header>

        <div className="content-area">
          <section className="welcome-row">
            <div>
              <div className="welcome-title">
                <span className="welcome-spark">✳</span>
                <h1>{t.welcome}</h1>
              </div>
              <p>{t.overviewHint}</p>
            </div>
            <div className="welcome-actions">
              <button type="button" className="button button-outline" onClick={exportBackup}>
                <Download size={15} />
                {t.backup}
              </button>
              <button type="button" className="button button-primary" onClick={() => setModalPerson(null)}>
                <Plus size={16} />
                {t.addStudent}
              </button>
            </div>
          </section>

          {activeView === 'overview' && (
            <>
              <StatsCards
                t={t}
                students={students.length}
                attendanceRate={attendanceRate}
                revenue={revenue}
                debt={pendingDebt}
                formatMoney={formatMoney}
              />
              <div className="overview-grid">
                <section className="panel-card surface-card overview-attendance">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">{t.attendance}</span>
                      <h2>{t.todayAttendance}</h2>
                    </div>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => selectView('attendance')}
                    >
                      {t.viewAll}<ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className="attendance-summary">
                    <div
                      className="ring-chart"
                      style={{
                        background: `conic-gradient(var(--accent) ${attendanceRate}%, var(--surface-muted) 0)`,
                      }}
                    >
                      <div><strong>{attendanceRate}%</strong><span>{t.today}</span></div>
                    </div>
                    <div className="attendance-legend">
                      <div>
                        <span className="legend-dot green" /><span>{t.present}</span>
                        <strong>{todaysStudentAttendance.filter((record) => record.status === 'present').length}</strong>
                      </div>
                      <div>
                        <span className="legend-dot amber" /><span>{t.late}</span>
                        <strong>{todaysStudentAttendance.filter((record) => record.status === 'late').length}</strong>
                      </div>
                      <div>
                        <span className="legend-dot gray" /><span>{t.absent}</span>
                        <strong>{Math.max(0, students.length - arrivedCount)}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="attendance-note">
                    <span className="note-icon"><ShieldCheck size={16} /></span>
                    <span>
                      {language === 'uz'
                        ? 'Davomat ma’lumotlari real vaqtda yangilanadi'
                        : language === 'ru'
                          ? 'Данные посещаемости обновляются в реальном времени'
                          : 'Attendance data updates in real time'}
                    </span>
                  </div>
                </section>

                <section className="panel-card surface-card revenue-card">
                  <div className="panel-heading">
                    <div><span className="eyebrow">{t.monthlyRevenue}</span><h2>{formatMoney(revenue)}</h2></div>
                    <span className="revenue-icon"><WalletCards size={18} /></span>
                  </div>
                  {monthlyPayments.length === 0 ? (
                    <div className="empty-state compact-empty"><p>{t.emptyRevenue}</p></div>
                  ) : (
                    <div className="payment-summary">
                      <div>
                        <span className="legend-dot green" /><span>{t.paid}</span>
                        <strong>{monthlyPayments.filter((payment) => (
                          payment.totalFee > 0 && payment.paidAmount >= payment.totalFee
                        )).length}</strong>
                      </div>
                      <div>
                        <span className="legend-dot amber" /><span>{t.partial}</span>
                        <strong>{monthlyPayments.filter((payment) => (
                          payment.paidAmount > 0 && payment.paidAmount < payment.totalFee
                        )).length}</strong>
                      </div>
                      <div>
                        <span className="legend-dot gray" /><span>{t.unpaid}</span>
                        <strong>{monthlyPayments.filter((payment) => payment.paidAmount === 0).length}</strong>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              <div className="overview-grid lower-grid">
                <AttendancePanel
                  people={filteredPeople.filter((person) => person.role === 'student').slice(0, 5)}
                  hasStudents={students.length > 0}
                  records={data.attendance}
                  selectedDate={selectedDate}
                  language={language}
                  t={t}
                  onDateChange={setSelectedDate}
                  onUpdate={updateAttendance}
                  onExport={() => exportCsv('attendance')}
                />
                <TodoPanel
                  todos={data.todos}
                  t={t}
                  onAdd={addTodo}
                  onToggle={(id) => {
                    const todo = data.todos.find((item) => item.id === id);
                    if (todo) updateTodo(id, { completed: !todo.completed });
                  }}
                  onDelete={deleteTodo}
                />
              </div>

              <section className="overview-footer">
                <div className="footer-title">
                  <div><span className="eyebrow">{t.people}</span><h2>{t.latestStudents}</h2></div>
                  <button type="button" className="text-button" onClick={() => selectView('people')}>
                    {t.viewAll}<ArrowUpRight size={15} />
                  </button>
                </div>
                {students.length === 0 ? (
                  <div className="empty-state compact-empty">
                    <p>{t.emptyPeople}</p>
                    <button type="button" className="text-button" onClick={() => setModalPerson(null)}>
                      {t.addStudent}<Plus size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="recent-students">
                    {students.slice(0, 5).map((person) => (
                      <div className="recent-student" key={person.id}>
                        <span className="person-avatar">
                          {person.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                        </span>
                        <div>
                          <strong>{person.name}</strong>
                          <small>{courseLabel(person.course, language)} · {person.group}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {activeView === 'attendance' && (
            <>
              <div className="standalone-filter">{renderFilters()}</div>
              <AttendancePanel
                people={filteredPeople.filter((person) => person.role === 'student')}
                hasStudents={students.length > 0}
                records={data.attendance}
                selectedDate={selectedDate}
                language={language}
                t={t}
                onDateChange={setSelectedDate}
                onUpdate={updateAttendance}
                onExport={() => exportCsv('attendance')}
              />
            </>
          )}

          {activeView === 'payments' && (
            <>
              <div className="standalone-filter">{renderFilters()}</div>
              <PaymentsPanel
                people={filteredPeople.filter((person) => person.role === 'student')}
                hasStudents={students.length > 0}
                records={data.payments}
                month={month}
                onMonthChange={setMonth}
                language={language}
                t={t}
                formatMoney={formatMoney}
                onUpdate={updatePayment}
                onRemind={sendReminder}
                onExport={() => exportCsv('payments')}
              />
            </>
          )}

          {activeView === 'people' && peopleTable()}

          {activeView === 'tasks' && (
            <div className="tasks-page">
              <TodoPanel
                todos={data.todos}
                t={t}
                onAdd={addTodo}
                onToggle={(id) => {
                  const todo = data.todos.find((item) => item.id === id);
                  if (todo) updateTodo(id, { completed: !todo.completed });
                }}
                onDelete={deleteTodo}
              />
            </div>
          )}

          <footer className="page-footer">
            <span>© {new Date().getFullYear()} Bilim Academy</span>
            <span><CircleHelp size={13} />{language === 'uz' ? 'Yordam kerakmi?' : language === 'ru' ? 'Нужна помощь?' : 'Need help?'}</span>
          </footer>
        </div>
      </main>

      <div className="quick-actions">
        <button type="button" aria-label={t.backup} title={t.backup} onClick={exportBackup}>
          <Download size={17} />
        </button>
        <button
          type="button"
          aria-label={t.importBackup}
          title={t.importBackup}
          onClick={() => importRef.current?.click()}
        >
          <FileUp size={17} />
        </button>
        <input
          ref={importRef}
          className="visually-hidden"
          type="file"
          accept="application/json,.json"
          onChange={(event) => importBackup(event.target.files?.[0])}
        />
      </div>

      {modalPerson !== undefined && (
        <UserModal
          person={modalPerson}
          language={language}
          t={t}
          onClose={() => setModalPerson(undefined)}
          onSave={savePerson}
        />
      )}

      {toast && (
        <div key={toast.id} className={`toast toast-${toast.tone}`} role="status">
          <span className="toast-check">
            {toast.tone === 'success' ? <Check size={15} /> : <X size={15} />}
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}