/** Page number from the address (?page=), at least 1. */
export function pageParam(value: string | string[] | undefined) {
  const n = Number.parseInt(Array.isArray(value) ? (value[0] ?? "") : (value ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/** Clamps the requested page to what exists and gives the rows to fetch with .range(from, to). */
export function paging(requested: number, total: number, size: number) {
  const totalPages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, requested), totalPages);
  return { page, totalPages, from: (page - 1) * size, to: page * size - 1 };
}

/** The current address with another page; page 1 drops the parameter. */
export function pageHref(path: string, params: Record<string, string | string[] | undefined>, page: number) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key !== "page" && typeof value === "string" && value) sp.set(key, value);
  }
  if (page > 1) sp.set("page", String(page));
  const query = sp.toString();
  return query ? `${path}?${query}` : path;
}
