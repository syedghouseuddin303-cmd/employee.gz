export type PositionCode =
  | "EMPLOYEE"
  | "MANAGER"
  | "HR_ADMIN"
  | "FINANCE"
  | "IT_DESK"
  | "LD_ADMIN"
  | "LEADERSHIP"
  | "SYS_ADMIN";

export interface PositionConfig {
  code: PositionCode;
  title: string;
  shortTitle: string;
  description: string;
  demoEmail: string;
  demoCode: string;
  badgeColor: string;
  modules: string[];
}

export const POSITIONS: PositionConfig[] = [
  {
    code: "EMPLOYEE",
    title: "Employee",
    shortTitle: "Employee",
    description: "Profile, leave & attendance balances, tax, travel/expenses, goals, learning & tickets.",
    demoEmail: "employee@company.com",
    demoCode: "EMP-1001",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
    modules: [
      "My Profile & Onboarding",
      "Leave & Holiday Calendar",
      "Attendance & Shifts",
      "Tax & Annual Statements",
      "Travel & Reimbursements",
      "Performance & Engagement",
      "Learning Management",
      "Directory & Service Desk",
    ],
  },
  {
    code: "MANAGER",
    title: "People Manager",
    shortTitle: "Manager",
    description: "Review team requests, schedules, attendance exceptions, goals, feedback & appraisals.",
    demoEmail: "manager@company.com",
    demoCode: "MGR-2001",
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-200",
    modules: [
      "Team Dashboard",
      "Leave & WFH Approvals",
      "Attendance Exceptions",
      "Team Goals & Appraisals",
      "Travel & Expense Approvals",
      "Employee Self-Service",
    ],
  },
  {
    code: "HR_ADMIN",
    title: "HR Administrator",
    shortTitle: "HR Admin",
    description: "Employee lifecycle records, leave & holiday policies, onboarding & performance cycles.",
    demoEmail: "hr@company.com",
    demoCode: "HR-3001",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
    modules: [
      "Employee Master & Onboarding",
      "Leave & Holiday Policies",
      "Attendance Rules & Shifts",
      "Performance Cycles",
      "HR Analytics & Reports",
    ],
  },
  {
    code: "FINANCE",
    title: "Payroll / Finance",
    shortTitle: "Finance",
    description: "Tax & reimbursement rules, tax declarations, annual statements & finance approvals.",
    demoEmail: "finance@company.com",
    demoCode: "FIN-4001",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
    modules: [
      "Tax Declarations & Computation",
      "Annual Statements",
      "Expense & Travel Settlements",
      "Finance Reports",
    ],
  },
  {
    code: "IT_DESK",
    title: "IT Service Desk",
    shortTitle: "IT Desk",
    description: "Manage access, devices, software provisioning & IT service tickets.",
    demoEmail: "itdesk@company.com",
    demoCode: "IT-5001",
    badgeColor: "bg-cyan-100 text-cyan-800 border-cyan-200",
    modules: [
      "IT Service Tickets",
      "Access & Provisioning",
      "Device & Software Inventory",
    ],
  },
  {
    code: "LD_ADMIN",
    title: "L&D Administrator",
    shortTitle: "L&D Admin",
    description: "Publish courses, compliance assignments, learning paths & certifications.",
    demoEmail: "learning@company.com",
    demoCode: "LD-6001",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
    modules: [
      "Course Catalog",
      "Compliance Assignments",
      "Learning Paths & Certifications",
    ],
  },
  {
    code: "LEADERSHIP",
    title: "Leadership",
    shortTitle: "Leadership",
    description: "Aggregate workforce, performance, engagement, learning & service metrics.",
    demoEmail: "leadership@company.com",
    demoCode: "LDR-7001",
    badgeColor: "bg-rose-100 text-rose-800 border-rose-200",
    modules: [
      "Executive Workforce Metrics",
      "Engagement & e-NPS",
      "Performance & Learning Overview",
    ],
  },
  {
    code: "SYS_ADMIN",
    title: "System Administrator",
    shortTitle: "Sys Admin",
    description: "Configure access, integrations, platform health & audit evidence.",
    demoEmail: "sysadmin@company.com",
    demoCode: "SYS-8001",
    badgeColor: "bg-slate-200 text-slate-800 border-slate-300",
    modules: [
      "RBAC & Access Control",
      "Integrations & Webhooks",
      "Platform Health & Audit Logs",
    ],
  },
];

export function getPositionConfig(code: string): PositionConfig {
  return POSITIONS.find((p) => p.code === code) ?? POSITIONS[0];
}
