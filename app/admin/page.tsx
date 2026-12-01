import { redirect } from "next/navigation";

// The dashboard checks the sign-in and sends visitors to the login page if needed.
export default function AdminIndex() {
  redirect("/admin/dashboard");
}
