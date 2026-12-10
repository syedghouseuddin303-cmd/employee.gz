import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SEED_EMPLOYEES = [
  {
    employeeCode: "EMP-1001",
    email: "employee@company.com",
    name: "Aarav Sharma",
    passwordHash: "demo123",
    position: "EMPLOYEE",
    department: "Engineering",
  },
  {
    employeeCode: "MGR-2001",
    email: "manager@company.com",
    name: "Priya Nair",
    passwordHash: "demo123",
    position: "MANAGER",
    department: "Engineering",
  },
  {
    employeeCode: "HR-3001",
    email: "hr@company.com",
    name: "Meera Kapoor",
    passwordHash: "demo123",
    position: "HR_ADMIN",
    department: "Human Resources",
  },
  {
    employeeCode: "FIN-4001",
    email: "finance@company.com",
    name: "Rohan Verma",
    passwordHash: "demo123",
    position: "FINANCE",
    department: "Finance & Payroll",
  },
  {
    employeeCode: "IT-5001",
    email: "itdesk@company.com",
    name: "Vikram Singh",
    passwordHash: "demo123",
    position: "IT_DESK",
    department: "IT Service Desk",
  },
  {
    employeeCode: "LD-6001",
    email: "learning@company.com",
    name: "Ananya Iyer",
    passwordHash: "demo123",
    position: "LD_ADMIN",
    department: "Learning & Development",
  },
  {
    employeeCode: "LDR-7001",
    email: "leadership@company.com",
    name: "Siddharth Mehta",
    passwordHash: "demo123",
    position: "LEADERSHIP",
    department: "Executive",
  },
  {
    employeeCode: "SYS-8001",
    email: "sysadmin@company.com",
    name: "Kabir Joshi",
    passwordHash: "demo123",
    position: "SYS_ADMIN",
    department: "Platform Administration",
  },
];

async function main() {
  console.log("Seeding HRMS Employee Portal database...");

  for (const emp of SEED_EMPLOYEES) {
    await prisma.employee.upsert({
      where: { email: emp.email },
      update: {
        name: emp.name,
        position: emp.position,
        department: emp.department,
        isActive: true,
      },
      create: {
        ...emp,
        isActive: true,
      },
    });
    console.log(`  ✓ ${emp.position}: ${emp.email} (${emp.employeeCode})`);
  }

  console.log("Seeding completed.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
