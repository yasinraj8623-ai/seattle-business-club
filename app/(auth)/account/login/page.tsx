import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { getViewer } from "@/lib/viewer";
import AuthForm from "./AuthForm";

export const metadata = { title: "Member login", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const next = safeNext((await searchParams).redirect);

  const viewer = await getViewer();
  if (viewer?.allowed) redirect(viewer.admin && next === "/account" ? "/admin/dashboard" : next);

  return <AuthForm redirectTo={next} />;
}
