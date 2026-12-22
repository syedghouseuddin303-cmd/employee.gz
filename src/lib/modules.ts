export interface HrmsModule {
  slug: string;
  name: string;
  category: string;
  summary: string;
  ctaLabel: string;
  features: string[];
}

export const HRMS_MODULES: HrmsModule[] = [
  {
    slug: "profile",
    name: "Profile & Personal Info",
    category: "Core HR",
    summary: "Manage personal details, contacts, emergency contacts, bank info, and dependents.",
    ctaLabel: "Manage Profile",
    features: [
      "Update personal data & contact info",
      "Emergency contacts & dependents",
      "Bank details & split salary accounts",
      "Document & ID uploads",
    ],
  },
  {
    slug: "leave",
    name: "Leave Management",
    category: "Time & Leave",
    summary: "View balances, holiday calendar, apply for leave, comp-off or WFH, and track approvals.",
    ctaLabel: "Apply & Track Leave",
    features: [
      "Leave balances & history",
      "Single-day, multi-day, comp-off & WFH requests",
      "Holiday calendar & team leave calendar",
      "Approval status & manager comments",
    ],
  },
  {
    slug: "whos-out",
    name: "Who's Out / On Leave / WFH",
    category: "Time & Leave",
    summary: "See employees currently on holiday, on approved leave, or working from home.",
    ctaLabel: "View Who's Out",
    features: [
      "Employees on approved leave",
      "Holiday & festival leave tracking",
      "Work From Home (WFH) visibility",
    ],
  },
  {
    slug: "attendance",
    name: "Attendance & Shifts",
    category: "Time & Leave",
    summary: "Geo-tagged & selfie check-in/out, geo-fencing, regularization, and shift visibility.",
    ctaLabel: "Check In & Shifts",
    features: [
      "Punch in/out with geo-location & selfie",
      "Configurable geo-fencing",
      "Attendance regularization requests",
      "Shift schedules, overtime, late & early tracking",
    ],
  },
  {
    slug: "payroll",
    name: "Payroll & Tax",
    category: "Finance",
    summary: "Payslips, Form 16, tax declarations & proofs, regime switching, and annual statements.",
    ctaLabel: "View Payslips & Tax",
    features: [
      "Monthly payslips & payment history",
      "Salary revision letters & Form 16",
      "Tax declarations, proofs & regime switching",
      "Tax computation sheets & annual statements",
    ],
  },
  {
    slug: "expenses",
    name: "Expenses & Travel",
    category: "Finance",
    summary: "Travel requisitions, receipt capture, reimbursement claims with policy checks.",
    ctaLabel: "Submit Expense Claim",
    features: [
      "Travel requisitions & itinerary",
      "Receipt upload & capture",
      "Reimbursement claims with policy checks",
      "Settlement & reimbursement tracking",
    ],
  },
  {
    slug: "performance",
    name: "Performance & Goals",
    category: "Talent",
    summary: "OKRs and KPIs, continuous feedback, mid-year & annual appraisals, peer & manager reviews.",
    ctaLabel: "Track Goals & Reviews",
    features: [
      "OKRs & KPIs tracking",
      "Continuous feedback",
      "Mid-year & annual appraisal cycles",
      "Peer & manager reviews",
    ],
  },
  {
    slug: "learning",
    name: "Learning (LMS)",
    category: "Talent",
    summary: "Built-in LMS with courses, compliance training, learning paths, and certifications.",
    ctaLabel: "Browse Courses",
    features: [
      "Course catalog & learning paths",
      "Mandatory compliance training",
      "Certifications & progress tracking",
    ],
  },
  {
    slug: "engagement",
    name: "Engagement & Vibe",
    category: "Culture",
    summary: "Recognition and rewards, badges, surveys and polls, e-NPS, and celebrations.",
    ctaLabel: "Explore Vibe & Polls",
    features: [
      "Recognition, rewards & badges",
      "Surveys, polls & e-NPS",
      "Announcements & celebrations",
    ],
  },
  {
    slug: "directory",
    name: "Directory & Org Chart",
    category: "Organization",
    summary: "Searchable employee directory and interactive organizational chart.",
    ctaLabel: "Search Directory",
    features: [
      "Employee directory with department filters",
      "Interactive org chart & reporting lines",
    ],
  },
  {
    slug: "helpdesk",
    name: "Helpdesk Ticketing",
    category: "Support",
    summary: "Integrated HR, IT, and Finance ticketing with SLA tracking.",
    ctaLabel: "Raise Support Ticket",
    features: [
      "HR, IT & Finance ticket creation",
      "Integrated helpdesk status tracking",
    ],
  },
  {
    slug: "ai-assistant",
    name: "AI Assistant",
    category: "Support",
    summary: "Conversational GenAI bot for HR, IT, and Finance policy queries.",
    ctaLabel: "Ask AI Assistant",
    features: [
      "Conversational GenAI bot",
      "Instant answers for HR, IT & Finance queries",
    ],
  },
];

export function getModuleBySlug(slug: string): HrmsModule | undefined {
  return HRMS_MODULES.find((m) => m.slug === slug);
}
