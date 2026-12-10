import { Resend } from "resend";
import crypto from "crypto";

interface OtpRecord {
  email: string;
  position: string;
  code: string;
  expiresAt: Date;
  used: boolean;
}

// In-memory fallback store when MongoDB is not connected
const globalForOtp = globalThis as unknown as {
  otpStore: Map<string, OtpRecord> | undefined;
};
const memoryOtpStore = globalForOtp.otpStore ?? new Map<string, OtpRecord>();
if (process.env.NODE_ENV !== "production") {
  globalForOtp.otpStore = memoryOtpStore;
}

function getKey(email: string, position: string) {
  return `${email.toLowerCase()}::${position}`;
}

export function generateOtpCode(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export async function createAndSendOtp(email: string, position: string, positionTitle: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Try persisting to MongoDB via Prisma; fallback to in-memory store
  try {
    const { prisma } = await import("@/lib/prisma");
    await prisma.otpToken.create({
      data: {
        email: normalizedEmail,
        position,
        code,
        expiresAt,
      },
    });
  } catch {
    memoryOtpStore.set(getKey(normalizedEmail, position), {
      email: normalizedEmail,
      position,
      code,
      expiresAt,
      used: false,
    });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: fromEmail,
    to: [normalizedEmail],
    subject: `Your HRMS ${positionTitle} Login OTP: ${code}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 12px; color: #0f172a;">HRMS Employee Portal</h2>
        <p style="margin: 0 0 16px; color: #475569; font-size: 14px;">
          Use the following One-Time Password (OTP) to sign in as <strong>${positionTitle}</strong>:
        </p>
        <div style="background: #f1f5f9; padding: 16px; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1e293b;">
          ${code}
        </div>
        <p style="margin: 16px 0 0; color: #64748b; font-size: 12px;">
          This code expires in 10 minutes. If you did not request this, please ignore this email.
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message || "Failed to send OTP email.");
  }

  return { expiresAt };
}

export async function verifyOtpCode(
  email: string,
  position: string,
  code: string
): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  const now = new Date();

  try {
    const { prisma } = await import("@/lib/prisma");
    const record = await prisma.otpToken.findFirst({
      where: {
        email: normalizedEmail,
        position,
        code: code.trim(),
        used: false,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record) return false;

    await prisma.otpToken.update({
      where: { id: record.id },
      data: { used: true },
    });

    return true;
  } catch {
    const key = getKey(normalizedEmail, position);
    const record = memoryOtpStore.get(key);
    if (!record || record.used || record.expiresAt <= now || record.code !== code.trim()) {
      return false;
    }
    record.used = true;
    memoryOtpStore.set(key, record);
    return true;
  }
}
