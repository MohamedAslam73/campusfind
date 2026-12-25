const { Resend } = require('resend');
const { Item } = require('../models/Item');

const EMAIL_SUBJECT = 'CampusFind – Report Submission Confirmation';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatEmailDate(dateValue) {
  const date = new Date(dateValue || Date.now());
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildConfirmationEmailHtml(item) {
  const reportId = escapeHtml(item._id.toString());
  const studentName = escapeHtml(item.studentName);
  const itemName = escapeHtml(item.itemName);
  const reportType = escapeHtml(item.type);
  const submissionDate = escapeHtml(formatEmailDate(item.createdAt));
  const reportStatus = 'Pending';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${EMAIL_SUBJECT}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background-color:#1b243b;padding:24px 28px;text-align:left;">
              <p style="margin:0;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#7dd3fc;font-weight:700;">
                Kumaraguru College of Technology
              </p>
              <h1 style="margin:6px 0 0;font-size:22px;color:#ffffff;font-weight:800;">
                Campus<span style="color:#38bdf8;">Find</span>
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h2 style="margin:0 0 14px;font-size:18px;color:#1b243b;">
                Report Submission Confirmation
              </h2>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
                Dear <strong>${studentName}</strong>,
              </p>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#334155;">
                Thank you for submitting your report through CampusFind. Your report has been successfully received and is currently pending review. Our administration team will review your submission and contact you if any further information is required.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:22px;">
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;width:40%;">Report ID</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:700;">${reportId}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Student Name</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:600;">${studentName}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Item Name</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:600;">${itemName}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Report Type</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:600;">${reportType}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Submission Date</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">${submissionDate}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;font-size:13px;color:#64748b;">Report Status</td>
                  <td style="padding:12px 16px;font-size:13px;color:#1d4ed8;font-weight:700;">${reportStatus}</td>
                </tr>
              </table>

              <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">
                Kumaraguru College of Technology<br />
                <strong>CampusFind Team</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:14px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
              This is an automated confirmation from CampusFind – KCT Lost &amp; Found Portal.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Sends exactly one confirmation email per report using Resend.
 * Never throws: returns { sent, status, message } and updates DB delivery status.
 */
async function sendReportConfirmationEmail(item, { mailerClient } = {}) {
  // Atomic lock: only send if confirmationEmailSent is still false
  const claimed = await Item.findOneAndUpdate(
    { _id: item._id, confirmationEmailSent: false },
    { $set: { confirmationEmailSent: true } },
    { new: true }
  );

  if (!claimed) {
    return {
      sent: Boolean(item.confirmationEmailSent),
      status: item.confirmationEmailStatus || 'sent',
      duplicatePrevented: true,
      message: 'Confirmation email already processed for this report.',
    };
  }

  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromAddress = (
    process.env.EMAIL_FROM || 'CampusFind KCT <onboarding@resend.dev>'
  ).trim();

  if (!mailerClient && (!apiKey || /YOUR_RESEND/i.test(apiKey))) {
    const reason = 'Email service is not configured (RESEND_API_KEY missing).';
    await Item.findByIdAndUpdate(item._id, {
      $set: {
        confirmationEmailSent: false,
        confirmationEmailStatus: 'skipped',
        confirmationEmailError: reason,
      },
    });
    return {
      sent: false,
      status: 'skipped',
      message: 'Report saved, but confirmation email could not be sent right now.',
    };
  }

  try {
    const resend = mailerClient || new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to: [item.email],
      subject: EMAIL_SUBJECT,
      html: buildConfirmationEmailHtml(item),
    });

    if (error) {
      throw new Error(error.message || 'Email provider rejected the request.');
    }

    await Item.findByIdAndUpdate(item._id, {
      $set: {
        confirmationEmailSent: true,
        confirmationEmailStatus: 'sent',
        confirmationEmailError: null,
      },
    });

    return {
      sent: true,
      status: 'sent',
      emailId: data?.id || null,
      message: `Confirmation email sent to ${item.email}.`,
    };
  } catch (err) {
    const reason = err?.message || 'Failed to send confirmation email.';
    await Item.findByIdAndUpdate(item._id, {
      $set: {
        confirmationEmailSent: false,
        confirmationEmailStatus: 'failed',
        confirmationEmailError: reason,
      },
    });
    console.error(`[Email Error] Report ${item._id}:`, reason);
    return {
      sent: false,
      status: 'failed',
      message: 'Report saved, but confirmation email delivery failed.',
    };
  }
}

module.exports = {
  EMAIL_SUBJECT,
  buildConfirmationEmailHtml,
  sendReportConfirmationEmail,
};
