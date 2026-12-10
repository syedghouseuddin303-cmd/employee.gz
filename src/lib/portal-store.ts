export interface LeaveItem {
  id: string;
  employeeEmail: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  createdAt: string;
}

export interface AttendanceItem {
  id: string;
  employeeEmail: string;
  employeeName: string;
  action: string;
  location: string;
  note?: string;
  createdAt: string;
}

export interface ExpenseItem {
  id: string;
  employeeEmail: string;
  employeeName: string;
  category: string;
  amount: number;
  description: string;
  status: string;
  createdAt: string;
}

export interface TicketItem {
  id: string;
  employeeEmail: string;
  employeeName: string;
  department: string;
  subject: string;
  description: string;
  status: string;
  createdAt: string;
}

export interface ProfileItem {
  employeeEmail: string;
  phone: string;
  address: string;
  emergencyName: string;
  emergencyPhone: string;
  bankAccount: string;
  ifscCode: string;
}

interface PortalStore {
  leaves: LeaveItem[];
  attendance: AttendanceItem[];
  expenses: ExpenseItem[];
  tickets: TicketItem[];
  profiles: Map<string, ProfileItem>;
}

const g = globalThis as unknown as {
  portalStore?: PortalStore;
};

export const memoryStore: PortalStore =
  g.portalStore ??
  (g.portalStore = {
    leaves: [],
    attendance: [],
    expenses: [],
    tickets: [],
    profiles: new Map(),
  });
