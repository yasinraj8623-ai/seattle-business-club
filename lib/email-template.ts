// HTML layout for every email, matching the website: light panel, dark text, blue button.
// Email clients ignore most CSS, so this uses tables and inline styles only.

export type EmailContent = {
  heading: string;
  /** Paragraphs separated by a blank line; a single line break stays a line break. */
  body: string;
  /** A list such as the items of an order. */
  rows?: { label: string; value: string; strong?: boolean }[];
  /** Paragraphs shown after the rows and before the button. */
  after?: string;
  button?: { label: string; url: string };
  /** Small print under the button. */
  note?: string;
};

const FONT = "Manrope, 'Helvetica Neue', Helvetica, Arial, sans-serif";
const BLUE = "#4A5DF9";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const paragraphs = (text: string) =>
  text
    .trim()
    .split(/\n{2,}/)
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#1E1E1E;">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`,
    )
    .join("");

export function renderEmail(content: EmailContent, siteUrl: string) {
  const rows = content.rows?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;border-top:1px solid #E5E5E5;">${content.rows
        .map(
          (r) =>
            `<tr><td style="padding:10px 0;border-bottom:1px solid #E5E5E5;font-size:14px;line-height:20px;color:${r.strong ? "#1E1E1E" : "#6B6B6B"};font-weight:${r.strong ? 700 : 400};">${escapeHtml(r.label)}</td><td align="right" style="padding:10px 0 10px 16px;border-bottom:1px solid #E5E5E5;font-size:14px;line-height:20px;white-space:nowrap;color:${r.strong ? "#1E1E1E" : "#1E1E1E"};font-weight:${r.strong ? 700 : 400};">${escapeHtml(r.value)}</td></tr>`,
        )
        .join("")}</table>`
    : "";

  const button = content.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr><td style="background:${BLUE};"><a href="${escapeHtml(content.button.url)}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;">${escapeHtml(content.button.label)}</a></td></tr></table>`
    : "";

  const note = content.note
    ? `<p style="margin:0;font-size:13px;line-height:20px;color:#6B6B6B;">${escapeHtml(content.note).replace(/\n/g, "<br>")}</p>`
    : "";

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${escapeHtml(content.heading)}</title></head>
<body style="margin:0;padding:0;background:#F5F4F0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F4F0;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:${FONT};">
<tr><td style="padding:0 0 20px;"><a href="${escapeHtml(siteUrl)}" style="font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#1E1E1E;text-decoration:none;"><img src="${escapeHtml(siteUrl)}/email-logo.png" width="115" height="40" alt="Seattle Business Club" style="display:block;border:0;height:40px;width:115px;"></a></td></tr>
<tr><td style="background:#FFFFFF;border:1px solid #E5E5E5;border-top:3px solid ${BLUE};padding:32px 28px;">
<h1 style="margin:0 0 20px;font-size:24px;line-height:32px;font-weight:600;color:#1E1E1E;">${escapeHtml(content.heading)}</h1>
${paragraphs(content.body)}${rows}${content.after ? paragraphs(content.after) : ""}${button}${note}
</td></tr>
<tr><td style="padding:20px 4px 0;font-size:12px;line-height:18px;color:#6B6B6B;">Seattle Business Club &middot; Seattle, WA<br><a href="mailto:hello@seattlebusinessclub.com" style="color:#6B6B6B;">hello@seattlebusinessclub.com</a> &middot; <a href="${escapeHtml(siteUrl)}" style="color:#6B6B6B;">seattlebusinessclub.com</a></td></tr>
</table></td></tr></table></body></html>`;
}
