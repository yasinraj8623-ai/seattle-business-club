/** Only same-site paths, so a crafted link can't send someone to another website after sign-in. */
export function safeNext(value: unknown, fallback = "/account") {
  const path = String(value ?? "");
  return /^\/(?![/\\])[\w\-/?=&.%+,]*$/.test(path) ? path : fallback;
}
