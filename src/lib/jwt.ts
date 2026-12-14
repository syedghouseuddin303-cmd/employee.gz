import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { PositionCode } from "./positions";

export interface SessionPayload {
  id: string;
  name: string;
  email: string;
  employeeCode: string;
  position: PositionCode | string;
}

function getSecret() {
  const secret = process.env.AUTH_SECRET || "change-me-to-a-secure-random-secret";
  return new TextEncoder().encode(secret);
}

export async function signSessionJwt(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getSecret());
}

export async function verifySessionJwt(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.email || !payload.position) return null;
    return {
      id: String(payload.id ?? ""),
      name: String(payload.name ?? ""),
      email: String(payload.email),
      employeeCode: String(payload.employeeCode ?? ""),
      position: String(payload.position),
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("hrms_session")?.value;
  if (!token) return null;
  return verifySessionJwt(token);
}

/**
 * Verifies the session JWT AND confirms the underlying employee account is ACTIVE
 * (demo-* and otp-* fallback sessions without a DB/memory record remain active).
 */
export async function getActiveSessionUser(): Promise<SessionPayload | null> {
  const session = await getSessionUser();
  if (!session) return null;

  if (session.id.startsWith("demo-")) {
    return session;
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const employee = await prisma.employee.findUnique({
      where: { email: session.email.toLowerCase() },
      select: { isActive: true, accountStatus: true },
    });

    if (employee) {
      const status = employee.accountStatus || (employee.isActive ? "ACTIVE" : "DEACTIVATED");
      if (status !== "ACTIVE" || !employee.isActive) {
        return null;
      }
      return session;
    }
  } catch {
    // Fallback to in-memory store
  }

  const { registeredUsersStore } = await import("@/lib/account-status");
  const mem = registeredUsersStore.get(session.email.toLowerCase());
  if (mem && (mem.accountStatus !== "ACTIVE" || !mem.isActive)) {
    return null;
  }

  return session;
}
