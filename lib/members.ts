import { z } from "zod";

export const MEMBER_TIERS = ["standard", "premium", "founding"] as const;
export const MEMBER_STATUSES = ["active", "paused", "expired"] as const;

export type MemberRow = {
  id: string;
  memberNumber: number;
  applicationId: string | null;
  userId: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  photo: string | null;
  city: string | null;
  bio: string | null;
  jobTitle: string | null;
  company: string | null;
  industry: string | null;
  website: string | null;
  linkedin: string | null;
  instagram: string | null;
  offering: string | null;
  lookingFor: string | null;
  tier: (typeof MEMBER_TIERS)[number];
  status: (typeof MEMBER_STATUSES)[number];
  joinedOn: string; // YYYY-MM-DD
  renewsOn: string | null;
  notes: string | null;
};

export const MEMBER_COLUMNS =
  "id, memberNumber:member_number, applicationId:application_id, userId:user_id, fullName:full_name, email, phone, photo, city, bio, jobTitle:job_title, company, industry, website, linkedin, instagram, offering, lookingFor:looking_for, tier, status, joinedOn:joined_on, renewsOn:renews_on, notes";

export const memberCode = (n: number) => `SBC-${String(n).padStart(4, "0")}`;

const optional = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

export const memberSchema = z
  .object({
    applicationId: z
      .union([z.uuid(), z.literal("")])
      .transform((v) => v || null),
    fullName: z.string().trim().min(1, "Required").max(120),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email("Invalid email").max(254)),
    phone: optional(40),
    photo: optional(600),
    city: optional(80),
    bio: optional(2000),
    jobTitle: optional(120),
    company: optional(120),
    industry: optional(120),
    website: optional(300),
    linkedin: optional(300),
    instagram: optional(300),
    offering: optional(2000),
    lookingFor: optional(2000),
    tier: z.enum(MEMBER_TIERS),
    status: z.enum(MEMBER_STATUSES),
    joinedOn: z.iso.date("Pick a date"),
    renewsOn: z.union([z.iso.date(), z.literal("")]).transform((v) => v || null),
    notes: optional(4000),
  })
  .refine((d) => !d.renewsOn || d.renewsOn >= d.joinedOn, {
    path: ["renewsOn"],
    message: "Must be on or after the join date",
  });
