const DEFAULT_ADMIN_ALERT_EMAILS = ['classwork.admin@gmail.com', 'arvind90782@gmail.com'];

export interface AdminAlertPayload {
  event: string;
  actor: string;
  summary: string;
  details?: Record<string, string | number | null | undefined>;
}

export function getAdminAlertRecipients(): string[] {
  const raw = process.env.ADMIN_ALERT_EMAILS?.trim();
  if (!raw) return DEFAULT_ADMIN_ALERT_EMAILS;
  const parsed = raw
    .split(',')
    .map((e) => e.trim())
    .filter((e) => e.includes('@'));
  return parsed.length > 0 ? parsed : DEFAULT_ADMIN_ALERT_EMAILS;
}

function buildHtmlBody(payload: AdminAlertPayload): string {
  const rows = Object.entries(payload.details || {})
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 10px;border:1px solid #E8E0D5;font-weight:600;color:#603132;">${escapeHtml(k)}</td><td style="padding:6px 10px;border:1px solid #E8E0D5;color:#2C1B1B;">${escapeHtml(String(v))}</td></tr>`
    )
    .join('');

  return `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;border:1px solid #E8E0D5;border-radius:12px;overflow:hidden;background:#FAF8F5;">
      <div style="background:#603132;color:#FFFFFF;padding:16px 20px;">
        <div style="font-size:12px;color:#D7B56D;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Sangrah · Class 5E Alert</div>
        <h2 style="margin:4px 0 0;font-size:18px;">${escapeHtml(payload.event)}</h2>
      </div>
      <div style="padding:18px 20px;background:#FFFFFF;">
        <p style="margin:0 0 12px;font-size:14px;color:#2C1B1B;"><strong>By:</strong> ${escapeHtml(payload.actor)}</p>
        <p style="margin:0 0 14px;font-size:14px;color:#4A3E3A;line-height:1.5;">${escapeHtml(payload.summary)}</p>
        ${rows ? `<table style="width:100%;border-collapse:collapse;font-size:13px;">${rows}</table>` : ''}
      </div>
      <div style="padding:12px 20px;font-size:11px;color:#6B5E58;border-top:1px solid #E8E0D5;">
        Sent automatically by संग्रह (Sangrah) Class 5E Digital Notebook
      </div>
    </div>
  `;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Sends a non-blocking admin activity alert email via Resend (when RESEND_API_KEY is set).
 * Always fails silently on missing credentials or network errors so user actions never block.
 */
export function notifyAdminsOfActivity(payload: AdminAlertPayload): void {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return;

  const from = process.env.ALERT_FROM_EMAIL?.trim() || 'Sangrah Class 5E <onboarding@resend.dev>';
  const to = getAdminAlertRecipients();
  const subject = `[Sangrah 5E] ${payload.event}`;

  void fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to,
      subject,
      html: buildHtmlBody(payload),
    }),
  }).catch(() => {
    // Non-blocking alert: never fail primary request if email delivery fails
  });
}
