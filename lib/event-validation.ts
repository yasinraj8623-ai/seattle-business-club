import { z } from "zod";
import { EVENT_BADGES } from "@/lib/types";

const time = z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM");

export const eventSchema = z
  .object({
    title: z.string().trim().min(1, "Required").max(120),
    date: z.iso.date("Pick a date"),
    startTime: time,
    endTime: time,
    location: z.string().trim().min(1, "Required").max(120),
    image: z
      .string()
      .trim()
      .min(1, "Required")
      .max(600)
      .refine((v) => v.startsWith("/") || v.startsWith("https://"), "Use a /path or https:// URL"),
    badge: z.enum(EVENT_BADGES),
    slug: z
      .string()
      .trim()
      .max(80)
      .refine((v) => v === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), "Lowercase letters, numbers and hyphens only"),
    summary: z.string().trim().min(1, "Required").max(300),
    address: z.string().trim().max(200),
    price: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{1,5}(\.\d{1,2})?$/.test(v), "Use a number like 25 or 12.50"),
    capacity: z
      .string()
      .trim()
      .refine((v) => v === "" || /^[1-9]\d{0,5}$/.test(v), "Use a whole number above 0"),
    organizer: z.string().trim().max(120),
    contentJson: z
      .string()
      .max(2_000_000)
      .refine((s) => {
        try {
          return JSON.parse(s)?.type === "doc";
        } catch {
          return false;
        }
      }, "Invalid content")
      .refine((s) => !s.includes('"blob:'), "An image is still uploading"),
    contentHtml: z.string().max(1_000_000),
    published: z.boolean(),
  })
  .refine((d) => d.endTime > d.startTime, { path: ["endTime"], message: "Must be after start time" });
