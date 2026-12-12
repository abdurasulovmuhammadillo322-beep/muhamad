export type Language = 'uz' | 'ru' | 'en';
export type ThemeMode = 'morning' | 'day' | 'night';
export type Accent = 'indigo' | 'emerald' | 'amber' | 'rose';
export type Role = 'student' | 'teacher';
export type AttendanceStatus = 'present' | 'absent' | 'late';
export type PaymentStatus = 'paid' | 'unpaid' | 'partial';
export type Priority = 'high' | 'medium' | 'low';

export interface Person {
  id: string;
  name: string;
  phone: string;
  course: string;
  group: string;
  role: Role;
  enrollmentDate: string;
}

export interface AttendanceRecord {
  personId: string;
  date: string;
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
}

export interface PaymentRecord {
  personId: string;
  month: string;
  totalFee: number;
  paidAmount: number;
  paymentDate: string;
}

export interface TodoItem {
  id: string;
  title: string;
  priority: Priority;
  deadline: string;
  completed: boolean;
}

export interface AppData {
  people: Person[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  todos: TodoItem[];
}
