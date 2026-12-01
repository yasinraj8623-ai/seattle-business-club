// Row shapes the app uses. The select lists below map column names to these camelCase keys.

export const APPLICATION_STATUSES = ["pending", "approved", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const EVENT_BADGES = ["limited_seats", "members_free", "open"] as const;
export type EventBadge = (typeof EVENT_BADGES)[number];

export type ApplicationRow = {
  id: string;
  createdAt: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  age: number;
  city: string | null;
  profession: string | null;
  linkedin: string;
  instagram: string | null;
  website: string | null;
  source: string;
  passion: string;
  oneMessage: string;
  whyJoin: string;
  introduction: string | null;
  referralCode: string | null;
  status: ApplicationStatus;
  reviewedAt: string | null;
  notes: string | null;
};

export type EventRow = {
  id: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM:SS
  endTime: string;
  location: string;
  image: string;
  badge: EventBadge;
  published: boolean;
  slug: string;
  summary: string;
  address: string | null;
  priceCents: number | null; // null = not stated, 0 = free
  capacity: number | null;
  organizer: string | null;
};

export type EventDetailRow = EventRow & {
  contentJson: Record<string, unknown> | null;
  contentHtml: string;
};

export type BlogRow = {
  id: string;
  createdAt: string;
  updatedAt: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  authorName: string;
  publishedAt: string; // YYYY-MM-DD
  readTime: number;
  published: boolean;
  contentJson: Record<string, unknown>;
  contentHtml: string;
};

export const APPLICATION_COLUMNS =
  "id, createdAt:created_at, firstName:first_name, lastName:last_name, email, phone, age, city, profession, linkedin, instagram, website, source, passion, oneMessage:one_message, whyJoin:why_join, introduction, referralCode:referral_code, status, reviewedAt:reviewed_at, notes";

export const EVENT_COLUMNS =
  "id, createdAt:created_at, updatedAt:updated_at, title, date, startTime:start_time, endTime:end_time, location, image, badge, published, slug, summary, address, priceCents:price_cents, capacity, organizer";

export const EVENT_DETAIL_COLUMNS = `${EVENT_COLUMNS}, contentJson:content_json, contentHtml:content_html`;

export const BLOG_CARD_COLUMNS =
  "slug, title, excerpt, coverImage:cover_image, authorName:author_name, publishedAt:published_at, readTime:read_time";

export const BLOG_COLUMNS = `id, createdAt:created_at, updatedAt:updated_at, published, contentJson:content_json, contentHtml:content_html, ${BLOG_CARD_COLUMNS}`;
