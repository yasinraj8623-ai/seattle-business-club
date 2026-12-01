import type { ApplicationRow } from "@/lib/types";

export type AdminApplication = Omit<ApplicationRow, "createdAt" | "reviewedAt"> & {
  createdAt: string; // formatted on the server
  reviewedAt: string | null;
};
