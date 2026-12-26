import { Resend } from "resend";

/**
 * Email notifications via Resend.
 *
 * ADMIN_EMAIL — where approval-needed alerts go. Set this in your
 * env vars to your real inbox.
 *
 * EMAIL_FROM — the "from" address. Until you verify a domain in
 * Resend, this must stay "onboarding@resend.dev" (Resend's shared
 * sending address for unverified accounts) — anything else will
 * fail to send. Once you verify mbjsociety.space (or whatever
 * domain) in Resend's dashboard, switch this to something like
 * "MBJ Society <notifications@mbjsociety.space>".
 */
const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendAdminSignupNotification(params: {
  name: string;
  email: string;
  orderId: string;
}) {
  const adminEmail = process.env.ADMIN_EMAIL;
  const fromAddress = process.env.EMAIL_FROM || "onboarding@resend.dev";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  if (!adminEmail) {
    console.error("ADMIN_EMAIL is not set — skipping admin notification email.");
    return;
  }

  try {
    await resend.emails.send({
      from: fromAddress,
      to: adminEmail,
      subject: `New MBJ Society signup pending approval — ${params.name}`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px;">
          <h2 style="color: #12151A;">New signup awaiting approval</h2>
          <p><strong>Name:</strong> ${escapeHtml(params.name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(params.email)}</p>
          <p><strong>Order ID:</strong> ${escapeHtml(params.orderId)}</p>
          <p style="margin-top: 24px;">
            <a href="${siteUrl}/admin-panel"
               style="background:#C9A227;color:#12151A;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">
              Review in Admin Panel
            </a>
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send admin signup notification:", err);
  }
}

export async function sendMemberApprovalEmail(params: { name: string; email: string }) {
  const fromAddress = process.env.EMAIL_FROM || "onboarding@resend.dev";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  try {
    await resend.emails.send({
      from: fromAddress,
      to: params.email,
      subject: "You're in — welcome to The MBJ Society",
      html: `
        <div style="font-family: sans-serif; max-width: 480px;">
          <h2 style="color: #12151A;">Welcome to The MBJ Society, ${escapeHtml(params.name)}.</h2>
          <p>Your membership has been approved. You can log in now.</p>
          <p style="margin-top: 24px;">
            <a href="${siteUrl}/login"
               style="background:#C9A227;color:#12151A;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">
              Sign In
            </a>
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send member approval email:", err);
  }
}

export async function sendSupportReplyEmail(params: {
  name: string;
  email: string;
  subject: string;
  originalMessage: string;
  reply: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
}) {
  const fromAddress = process.env.EMAIL_FROM || "onboarding@resend.dev";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  try {
    await resend.emails.send({
      from: fromAddress,
      to: params.email,
      subject: `Re: ${params.subject} — MBJ Society Support`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px;">
          <h2 style="color: #12151A;">Hi ${escapeHtml(params.name)},</h2>
          <p>The MBJ Society team replied to your support message:</p>
          <div style="background:#F5F5F5;border-left:3px solid #C9A227;padding:12px 16px;margin:16px 0;white-space:pre-wrap;">${escapeHtml(params.reply)}</div>
          ${
            params.attachmentUrl
              ? `<p><a href="${params.attachmentUrl}" style="color:#C9A227;text-decoration:none;">📎 ${escapeHtml(params.attachmentName ?? "View attachment")}</a></p>`
              : ""
          }
          <p style="color:#666;font-size:13px;margin-top:24px;">
            Your original message:<br />
            <span style="white-space:pre-wrap;">${escapeHtml(params.originalMessage)}</span>
          </p>
          <p style="margin-top: 24px;">
            <a href="${siteUrl}/support"
               style="background:#C9A227;color:#12151A;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">
              Visit Support
            </a>
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send support reply email:", err);
  }
}

export async function sendAdminDirectEmail(params: {
  name?: string;
  email: string;
  subject: string;
  message: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
}) {
  const fromAddress = process.env.EMAIL_FROM || "onboarding@resend.dev";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  // Unlike the other senders here, this one throws instead of swallowing
  // the error — the admin is sending a one-off message with no ticket
  // behind it, so if it fails they need to know immediately rather than
  // seeing a silent success.
  await resend.emails.send({
    from: fromAddress,
    to: params.email,
    subject: params.subject,
    html: `
      <div style="font-family: sans-serif; max-width: 480px;">
        <h2 style="color: #12151A;">Hi ${escapeHtml(params.name || "there")},</h2>
        <div style="white-space:pre-wrap;line-height:1.6;">${escapeHtml(params.message)}</div>
        ${
          params.attachmentUrl
            ? `<p><a href="${params.attachmentUrl}" style="color:#C9A227;text-decoration:none;">📎 ${escapeHtml(params.attachmentName ?? "View attachment")}</a></p>`
            : ""
        }
        <p style="margin-top: 24px;">
          <a href="${siteUrl}"
             style="background:#C9A227;color:#12151A;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">
            Visit The MBJ Society
          </a>
        </p>
      </div>
    `,
  });
}

export async function sendAdminMemberReplyNotification(params: {
  memberEmail: string;
  subject: string;
  body: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
}) {
  const adminEmail = process.env.ADMIN_EMAIL;
  const fromAddress = process.env.EMAIL_FROM || "onboarding@resend.dev";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  if (!adminEmail) {
    console.error("ADMIN_EMAIL is not set — skipping member reply notification.");
    return;
  }

  try {
    const { error } = await resend.emails.send({
      from: fromAddress,
      to: adminEmail,
      replyTo: params.memberEmail,
      subject: `New member reply — ${params.subject}`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px;">
          <h2 style="color: #12151A;">New reply from a member</h2>
          <p><strong>From:</strong> ${escapeHtml(params.memberEmail)}</p>
          <p><strong>Thread:</strong> ${escapeHtml(params.subject)}</p>
          <div style="background:#F5F5F5;border-left:3px solid #C9A227;padding:12px 16px;margin:16px 0;white-space:pre-wrap;">${escapeHtml(params.body || "(attachment only)")}</div>
          ${
            params.attachmentUrl
              ? `<p><a href="${params.attachmentUrl}" style="color:#C9A227;text-decoration:none;">📎 ${escapeHtml(params.attachmentName ?? "View attachment")}</a></p>`
              : ""
          }
          <p style="margin-top: 24px;">
            <a href="${siteUrl}/admin/support"
               style="background:#C9A227;color:#12151A;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">
              Open Support Tickets
            </a>
          </p>
        </div>
      `,
    });
    if (error) console.error("Member reply notification failed:", error);
  } catch (err) {
    console.error("Failed to send member reply notification:", err);
  }
}

/** NEW — call-request workflow (section 4 of the call-system brief). */

export async function sendCallRequestAdminNotification(params: { email: string; reason: string }) {
  const adminEmail = process.env.ADMIN_EMAIL;
  const fromAddress = process.env.EMAIL_FROM || "onboarding@resend.dev";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  if (!adminEmail) {
    console.error("ADMIN_EMAIL is not set — skipping call request admin notification.");
    return;
  }

  try {
    await resend.emails.send({
      from: fromAddress,
      to: adminEmail,
      replyTo: params.email,
      subject: `New call request — ${params.email}`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px;">
          <h2 style="color: #12151A;">New call request</h2>
          <p><strong>From:</strong> ${escapeHtml(params.email)}</p>
          <div style="background:#F5F5F5;border-left:3px solid #C9A227;padding:12px 16px;margin:16px 0;white-space:pre-wrap;">${escapeHtml(params.reason)}</div>
          <p style="margin-top: 24px;">
            <a href="${siteUrl}/admin/calls"
               style="background:#C9A227;color:#12151A;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">
              Review Call Requests
            </a>
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send call request admin notification:", err);
  }
}

export async function sendCallScheduledEmail(params: { email: string; scheduledAt: string }) {
  const fromAddress = process.env.EMAIL_FROM || "onboarding@resend.dev";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const when = new Date(params.scheduledAt).toLocaleString("en-US", {
    dateStyle: "full",
    timeStyle: "short",
  });

  try {
    await resend.emails.send({
      from: fromAddress,
      to: params.email,
      subject: "Your callback has been scheduled — MBJ Society",
      html: `
        <div style="font-family: sans-serif; max-width: 480px;">
          <h2 style="color: #12151A;">Your call request has been approved.</h2>
          <p>A callback has been scheduled for:</p>
          <p style="font-size:18px;font-weight:600;color:#C9A227;">${escapeHtml(when)}</p>
          <p>Please ensure you're available at the scheduled time — you'll receive an
          incoming-call notification when it starts.</p>
          <p style="margin-top: 24px;">
            <a href="${siteUrl}/account"
               style="background:#C9A227;color:#12151A;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">
              View in Your Account
            </a>
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send call scheduled email:", err);
  }
}

export async function sendCallDeclinedEmail(params: { email: string }) {
  const fromAddress = process.env.EMAIL_FROM || "onboarding@resend.dev";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  try {
    await resend.emails.send({
      from: fromAddress,
      to: params.email,
      subject: "An update on your call request — MBJ Society",
      html: `
        <div style="font-family: sans-serif; max-width: 480px;">
          <h2 style="color: #12151A;">An update on your call request</h2>
          <p>We're not able to schedule a callback for this request right now. You're
          welcome to submit a new request at any time.</p>
          <p style="margin-top: 24px;">
            <a href="${siteUrl}/account"
               style="background:#C9A227;color:#12151A;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">
              Visit Your Account
            </a>
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send call declined email:", err);
  }
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
