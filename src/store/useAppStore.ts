import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type TransactionType = 'INCOME' | 'EXPENSE';
export type TransactionCategory = 'BAR' | 'MAINTENANCE' | 'SALARY' | 'SUBSCRIPTION' | 'OTHER';
export type ShiftStatus = 'OPEN' | 'CLOSED';
export type AppRole = 'ADMIN' | 'RECEPTIONIST';

export interface StaffMember {
  id: string;
  username: string;
  role: AppRole;
  passwordHash: string;
  isClockedIn?: boolean;
  lastClockIn?: string;
  baseSalary?: number;
  accruedBonuses?: number;
  accruedDeductions?: number;
  lastSalaryPaidAt?: string;
}

export interface Transaction {
  id: string;
  shiftId: string;
  type: TransactionType;
  amount: number;
  description: string;
  category: TransactionCategory;
  staffId?: string; // Links transaction to specific staff member (e.g. for salaries)
  memberId?: string; // Links income to a specific member (for subscriptions)
  subscriptionDetails?: {
    days: number;
    sessions: number;
  };
  createdAt: Date;
}

export interface Shift {
  id: string;
  userId: string;
  staffName?: string;
  startTime: Date;
  endTime?: Date | null;
  startingBalance: number;
  expectedCash: number;
  actualCash?: number;
  discrepancy?: number;
  totalIncome?: number;
  totalExpenses?: number;
  status: ShiftStatus;
  netCash: number;
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  email?: string;
  plan: string;
  status: 'نشط' | 'منتهي' | 'معلق';
  expiry: string; // ISO format date
  totalSessions: number;
  usedSessions: number;
  lastVisit: string;
  isCoach?: boolean;
  isClockedIn?: boolean;
  lastClockIn?: string;
  baseSalary?: number;
  accruedBonuses?: number;
  accruedDeductions?: number;
  lastSalaryPaidAt?: string;
}

export interface AttendanceRecord {
  id: string;
  timestamp: number;
  time: string;
  date: string; // Added date for easier filtering
  memberName: string;
  phone: string;
  barcode: string;
  type?: 'IN' | 'OUT';
  shiftId?: string; // Links attendance to a specific cashier shift
  status?: string;
  isCoach?: boolean;
  isDoubleEntry?: boolean; // Flag to indicate a forced entry on same day
}

export interface SubscriptionPackage {
  id: string;
  name: string;
  days: number;
  sessions: number;
  price: number;
  isActive: boolean;
}

interface AppState {
  members: Member[];
  addMember: (m: Member) => void;
  updateMember: (id: string, data: Partial<Member>) => void;
  removeMember: (id: string) => void;

  packages: SubscriptionPackage[];
  addPackage: (p: SubscriptionPackage) => void;
  updatePackage: (id: string, data: Partial<SubscriptionPackage>) => void;
  removePackage: (id: string) => void;

  staff: StaffMember[];
  addStaff: (s: StaffMember) => void;
  updateStaff: (id: string, data: Partial<StaffMember>) => void;
  removeStaff: (id: string) => void;

  shifts: Shift[];
  currentShift: Shift | null;
  transactions: Transaction[];
  openShift: (shift: Shift) => void;
  closeShift: (shift: Shift) => void;
  addTransaction: (t: Transaction) => void;

  attendanceLog: AttendanceRecord[];
  addAttendance: (a: AttendanceRecord) => void;

  barcodeSequence: number;
  updateBarcodeSequence: (seq: number) => void;
  barcodePrefix: string;
  updateBarcodePrefix: (prefix: string) => void;
  barcodeSequenceChangeCount: number;
  incrementBarcodeSequenceChangeCount: () => void;
  replaceState: (newState: any) => void;
}

const INITIAL_MEMBERS: Member[] = [
  { id: 'GYM-001', name: 'أحمد حسن', phone: '01012345678', email: 'ahmed@example.com', plan: 'سنوي مميز', status: 'نشط', expiry: '2027-01-15', totalSessions: 12, usedSessions: 5, lastVisit: 'منذ ساعتين' },
  { id: 'GYM-002', name: 'سارة محمد', phone: '01112345678', email: 'sara@example.com', plan: 'شهري أساسي', status: 'نشط', expiry: '2026-05-02', totalSessions: 30, usedSessions: 12, lastVisit: 'منذ يومين' },
  { id: 'GYM-003', name: 'يوسف علي', phone: '01212345678', email: 'youssef@example.com', plan: 'VIP أسود', status: 'نشط', expiry: '2026-06-12', totalSessions: 4, usedSessions: 1, lastVisit: 'الآن' },
  { id: 'GYM-104', name: 'منى أحمد', phone: '01512345678', email: 'mona@example.com', plan: 'شهري أساسي', status: 'نشط', expiry: '2026-04-28', totalSessions: 12, usedSessions: 10, lastVisit: 'أمس' },
  { id: 'GYM-105', name: 'خالد محمود', phone: '01098765432', email: 'khaled@example.com', plan: 'كوكتيل تمارين', status: 'نشط', expiry: '2026-04-25', totalSessions: 8, usedSessions: 3, lastVisit: 'منذ ٤ ساعات' },
  { 
    id: 'GYM-777', 
    name: 'محمد أحمد', 
    phone: '01012345678', 
    email: 'coach1@gym.com', 
    plan: 'كابتن / مدرب', 
    status: 'نشط', 
    expiry: '2030-01-01', 
    totalSessions: 9999, 
    usedSessions: 0, 
    lastVisit: 'اليوم', 
    isCoach: true,
    baseSalary: 5000,
    accruedBonuses: 500,
    accruedDeductions: 0
  },
  { 
    id: 'GYM-888', 
    name: 'فاطمة علي', 
    phone: '01198765432', 
    email: 'coach2@gym.com', 
    plan: 'كابتن / مدرب', 
    status: 'نشط', 
    expiry: '2030-01-01', 
    totalSessions: 9999, 
    usedSessions: 0, 
    lastVisit: 'أمس', 
    isCoach: true,
    baseSalary: 3500,
    accruedBonuses: 0,
    accruedDeductions: 100
  },
];

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      members: INITIAL_MEMBERS,
      addMember: (m) => set((state) => ({ members: [m, ...state.members] })),
      updateMember: (id, data) => set((state) => ({
        members: state.members.map((m) => (m.id === id ? { ...m, ...data } : m)),
      })),
      removeMember: (id) => set((state) => ({
        members: state.members.filter((m) => m.id !== id),
      })),

      packages: [
        { id: 'PKG-1', name: 'باقة شهرية', days: 30, sessions: 12, price: 300, isActive: true },
        { id: 'PKG-2', name: 'باقة ربع سنوية', days: 90, sessions: 36, price: 800, isActive: true }
      ],
      addPackage: (p) => set((state) => ({ packages: [p, ...state.packages] })),
      updatePackage: (id, data) => set((state) => ({
        packages: state.packages.map((p) => (p.id === id ? { ...p, ...data } : p)),
      })),
      removePackage: (id) => set((state) => ({
        packages: state.packages.filter((p) => p.id !== id),
      })),

      staff: [
        { id: 'ADM-1', username: 'admin', role: 'ADMIN', passwordHash: '$2a$10$simulatedHashForAdmin', baseSalary: 8000, accruedBonuses: 0, accruedDeductions: 0 },
        { id: 'REC-1', username: 'recep', role: 'RECEPTIONIST', passwordHash: '$2a$10$simulatedHashForRecep', baseSalary: 3500, accruedBonuses: 200, accruedDeductions: 50 },
      ],
      addStaff: (s) => set((state) => ({ staff: [s, ...state.staff] })),
      updateStaff: (id, data) => set((state) => ({
        staff: state.staff.map((s) => (s.id === id ? { ...s, ...data } : s)),
      })),
      removeStaff: (id) => set((state) => ({
        staff: state.staff.filter((s) => s.id !== id),
      })),

      shifts: [],
      currentShift: null,
      transactions: [],
      openShift: (shift) => set((state) => ({
        currentShift: shift,
        shifts: [...state.shifts, shift],
      })),
      closeShift: (shift) => set((state) => ({
        currentShift: null,
        shifts: state.shifts.map(s => s.id === shift.id ? shift : s)
      })),
      addTransaction: (t) => set((state) => ({
        transactions: [t, ...state.transactions]
      })),

      attendanceLog: [],
      addAttendance: (a) => set((state) => ({
        attendanceLog: [a, ...state.attendanceLog]
      })),

      barcodeSequence: 560,
      barcodePrefix: 'GYM-',
      updateBarcodeSequence: (seq) => set({ barcodeSequence: seq }),
      updateBarcodePrefix: (prefix) => set({ barcodePrefix: prefix }),
      barcodeSequenceChangeCount: 0,
      incrementBarcodeSequenceChangeCount: () => set((state) => ({ barcodeSequenceChangeCount: state.barcodeSequenceChangeCount + 1 })),
      
      // Data Management
      replaceState: (newState: any) => set((state) => ({
        ...state,
        ...newState,
        // We preserve specific sensitive fields if needed, but for a full import we usually want everything
      })),
    }),
    {
      name: 'vigor-gym-storage',
    }
  )
);
