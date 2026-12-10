import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const instant = false;

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("hrms_session")?.value;

  if (token) {
    redirect("/dashboard");
  }

  redirect("/login");
}
