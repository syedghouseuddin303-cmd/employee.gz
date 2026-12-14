import { NextResponse } from "next/server";
import { memoryStore } from "@/lib/portal-store";
import { getActiveSessionUser } from "@/lib/jwt";

function getProfileKey(email: string, position: string) {
  return `${email.toLowerCase()}::${position}`;
}

function validateProfile(body: Record<string, unknown>) {
  const phone = String(body.phone ?? "").trim();
  const address = String(body.address ?? "").trim();
  const emergencyName = String(body.emergencyName ?? "").trim();
  const emergencyPhone = String(body.emergencyPhone ?? "").trim();
  const bankAccount = String(body.bankAccount ?? "").trim();
  const ifscCode = String(body.ifscCode ?? "").trim().toUpperCase();

  const phoneRegex = /^\+?[0-9\s-]{10,15}$/;
  const bankRegex = /^[0-9]{9,18}$/;
  const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;

  if (!phoneRegex.test(phone)) {
    return { error: "Phone number must be 10–15 digits (optional +)." };
  }
  if (address.length < 5) {
    return { error: "Address must be at least 5 characters." };
  }
  if (emergencyName.length < 2) {
    return { error: "Emergency contact name must be at least 2 characters." };
  }
  if (!phoneRegex.test(emergencyPhone)) {
    return { error: "Emergency contact phone must be 10–15 digits." };
  }
  if (phone.replace(/\D/g, "") === emergencyPhone.replace(/\D/g, "")) {
    return { error: "Emergency phone cannot be the same as your personal phone." };
  }
  if (!bankRegex.test(bankAccount)) {
    return { error: "Bank account number must be 9–18 digits." };
  }
  if (!ifscRegex.test(ifscCode)) {
    return { error: "IFSC code must be 11 characters (e.g. HDFC0001234)." };
  }

  return {
    data: {
      phone,
      address,
      emergencyName,
      emergencyPhone,
      bankAccount,
      ifscCode,
    },
  };
}

export async function GET() {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const key = getProfileKey(user.email, user.position);
  const existing = memoryStore.profiles.get(key) ?? {
    employeeEmail: user.email,
    phone: "",
    address: "",
    emergencyName: "",
    emergencyPhone: "",
    bankAccount: "",
    ifscCode: "",
  };

  return NextResponse.json({
    profile: existing,
    owner: {
      email: user.email,
      position: user.position,
    },
  });
}

export async function POST(request: Request) {
  const user = await getActiveSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const result = validateProfile(body);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const key = getProfileKey(user.email, user.position);
  const profile = {
    employeeEmail: user.email,
    ...result.data,
  };

  memoryStore.profiles.set(key, profile);
  return NextResponse.json({ profile, saved: true });
}
