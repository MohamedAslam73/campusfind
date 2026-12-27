const { Item } = require('../models/Item');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

const EMAIL_SUBJECTS = {
  FOUND_SUBMISSION: 'CampusFind | Found Item Submission Receipt',
  LOST_SUBMISSION: 'CampusFind | Lost Item Submission Receipt',
  OWNER_RETURN: 'CampusFind | Your Lost Item Has Been Successfully Returned',
  FINDER_RETURN: 'CampusFind | The Item You Reported Has Been Successfully Returned',
};

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeHeaderValue(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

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

function getBrevoConfig() {
  const apiKey = String(process.env.BREVO_API_KEY || '').trim();
  const fromName = sanitizeHeaderValue(process.env.EMAIL_FROM_NAME || 'CampusFind');
  const fromEmail = sanitizeHeaderValue(process.env.EMAIL_FROM || '');

  const hasValidKey = Boolean(apiKey && !/YOUR_BREVO|change-this/i.test(apiKey));
  const hasValidSender = SIMPLE_EMAIL_REGEX.test(fromEmail);

  return {
    apiKey,
    fromName,
    fromEmail,
    configured: hasValidKey && hasValidSender,
    missingReason: !hasValidKey
      ? 'Brevo email service is not configured (set BREVO_API_KEY).'
      : !hasValidSender
        ? 'Verified sender email is missing or invalid (set EMAIL_FROM).'
        : null,
  };
}

function renderEmailShell({
  subject,
  greetingName,
  introParagraphs,
  receiptTitle,
  rows,
  statusLabel,
  statusVariant = 'info',
  sectionTitle,
  sectionParagraphs,
}) {
  const badgeColors =
    statusVariant === 'success'
      ? { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' }
      : statusVariant === 'warning'
        ? { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' }
        : { bg: '#f0fdfa', text: '#0f766e', border: '#99f6e4' };

  const highlightBoxColors =
    statusVariant === 'success'
      ? { bg: '#ecfdf5', border: '#a7f3d0', title: '#065f46' }
      : { bg: '#eff6ff', border: '#bfdbfe', title: '#1e3a8a' };

  const rowsHtml = rows
    .map(
      ({ label, value }, index) => `
      <tr>
        <td style="padding:10px 14px;${index < rows.length - 1 ? 'border-bottom:1px solid #e2e8f0;' : ''}font-size:13px;color:#64748b;width:42%;">${escapeHtml(label)}</td>
        <td style="padding:10px 14px;${index < rows.length - 1 ? 'border-bottom:1px solid #e2e8f0;' : ''}font-size:13px;color:#0f172a;font-weight:600;">${escapeHtml(value)}</td>
      </tr>`
    )
    .join('');

  const introHtml = introParagraphs
    .map(
      (p) =>
        `<p style="margin:0 0 12px;font-size:14px;line-height:1.65;color:#334155;">${escapeHtml(p)}</p>`
    )
    .join('');

  const sectionHtml = sectionParagraphs
    .map(
      (p) =>
        `<p style="margin:0 0 10px;font-size:13.5px;line-height:1.6;color:#334155;">${escapeHtml(p)}</p>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background-color:#1b243b;padding:22px 28px;">
              <p style="margin:0;font-size:11px;letter-spacing:1.3px;text-transform:uppercase;color:#7dd3fc;font-weight:700;">
                Kumaraguru College of Technology
              </p>
              <h1 style="margin:6px 0 2px;font-size:22px;color:#ffffff;font-weight:800;">
                CAMPUS<span style="color:#38bdf8;">FIND</span>
              </h1>
              <p style="margin:0;font-size:12px;color:#cbd5e1;">
                Campus Lost &amp; Found Management System
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:26px 28px;">
              <p style="margin:0 0 14px;font-size:15px;color:#0f172a;">
                Hello <strong>${escapeHtml(greetingName)}</strong>,
              </p>

              ${introHtml}

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:18px 0;">
                <tr>
                  <td colspan="2" style="padding:12px 14px;border-bottom:1px solid #e2e8f0;background-color:#f1f5f9;font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#1b243b;">
                    ${escapeHtml(receiptTitle)}
                  </td>
                </tr>
                ${rowsHtml}
                <tr>
                  <td style="padding:11px 14px;border-top:1px solid #e2e8f0;font-size:13px;color:#64748b;">Status</td>
                  <td style="padding:11px 14px;border-top:1px solid #e2e8f0;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background-color:${badgeColors.bg};color:${badgeColors.text};border:1px solid ${badgeColors.border};">
                      ${escapeHtml(statusLabel)}
                    </span>
                  </td>
                </tr>
              </table>

              <div style="background-color:${highlightBoxColors.bg};border:1px solid ${highlightBoxColors.border};border-radius:10px;padding:16px 18px;margin-bottom:20px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.7px;text-transform:uppercase;color:${highlightBoxColors.title};">
                  ${escapeHtml(sectionTitle)}
                </p>
                ${sectionHtml}
              </div>

              <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">
                Best regards,<br />
                <strong>Team CampusFind</strong><br />
                <span style="font-size:12.5px;color:#64748b;">Campus Lost &amp; Found Management System</span>
              </p>
            </td>
          </tr>

          <tr>
            <td style="background-color:#f8fafc;padding:14px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
              Automated notification from CampusFind – Kumaraguru College of Technology.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildFoundSubmissionContent(item) {
  const reportId = String(item._id);
  const submissionDate = formatEmailDate(item.createdAt);
  const statusLabel = 'Found – Awaiting Admin Handover';

  const introParagraphs = [
    'Thank you for taking the initiative to report a found item through CampusFind.',
    'Your Found Item report has been successfully submitted and recorded in our system.',
  ];
  const sectionParagraphs = [
    'Please hand over the found item to the CampusFind Admin Office at your earliest convenience.',
    'Once the item is physically received by the admin, its tracking status will be updated in your CampusFind dashboard.',
    'You can monitor the progress of the item through the Found Item Tracking section.',
    'Thank you for your honesty, responsibility and contribution towards creating a trustworthy campus community.',
  ];

  const rows = [
    { label: 'Report ID', value: reportId },
    { label: 'Item Name', value: item.itemName },
    { label: 'Found Location', value: item.location },
    { label: 'Submission Date', value: submissionDate },
  ];

  const html = renderEmailShell({
    subject: EMAIL_SUBJECTS.FOUND_SUBMISSION,
    greetingName: item.studentName,
    introParagraphs,
    receiptTitle: 'Report Details',
    rows,
    statusLabel,
    statusVariant: 'info',
    sectionTitle: 'Next Step',
    sectionParagraphs,
  });

  const text = [
    `Hello ${item.studentName},`,
    '',
    ...introParagraphs,
    '',
    'Report Details:',
    `- Report ID: ${reportId}`,
    `- Item Name: ${item.itemName}`,
    `- Found Location: ${item.location}`,
    `- Submission Date: ${submissionDate}`,
    `- Current Status: ${statusLabel}`,
    '',
    'Next Step:',
    ...sectionParagraphs,
    '',
    'Best regards,',
    'Team CampusFind',
    'Campus Lost & Found Management System',
  ].join('\n');

  return { subject: EMAIL_SUBJECTS.FOUND_SUBMISSION, html, text };
}

function buildLostSubmissionContent(item) {
  const reportId = String(item._id);
  const submissionDate = formatEmailDate(item.createdAt);
  const statusLabel = 'Searching';

  const introParagraphs = [
    'We understand how important your lost belongings are to you.',
    'Your Lost Item report has been successfully submitted and registered with CampusFind.',
  ];
  const sectionParagraphs = [
    'Our CampusFind team will review your report and update its status when your item is identified.',
    'Once the item is found and received by the CampusFind Admin Office, you will be able to track its progress through your dashboard.',
    'You can check the status of your report in the Lost Item Tracking section.',
    'Please keep your report reference for future communication and verification.',
    'We will do our best to help you reconnect with your lost belongings.',
  ];

  const rows = [
    { label: 'Report ID', value: reportId },
    { label: 'Item Name', value: item.itemName },
    { label: 'Lost Location', value: item.location },
    { label: 'Submission Date', value: submissionDate },
  ];

  const html = renderEmailShell({
    subject: EMAIL_SUBJECTS.LOST_SUBMISSION,
    greetingName: item.studentName,
    introParagraphs,
    receiptTitle: 'Report Details',
    rows,
    statusLabel,
    statusVariant: 'warning',
    sectionTitle: 'What Happens Next?',
    sectionParagraphs,
  });

  const text = [
    `Hello ${item.studentName},`,
    '',
    ...introParagraphs,
    '',
    'Report Details:',
    `- Report ID: ${reportId}`,
    `- Item Name: ${item.itemName}`,
    `- Lost Location: ${item.location}`,
    `- Submission Date: ${submissionDate}`,
    `- Current Status: ${statusLabel}`,
    '',
    'What Happens Next?',
    ...sectionParagraphs,
    '',
    'Best regards,',
    'Team CampusFind',
    'Campus Lost & Found Management System',
  ].join('\n');

  return { subject: EMAIL_SUBJECTS.LOST_SUBMISSION, html, text };
}

function buildLostReturnContent(ownerItem) {
  const reportId = String(ownerItem._id);
  const returnDate = formatEmailDate(ownerItem.returnedAt || Date.now());
  const statusLabel = 'Returned Successfully';

  const introParagraphs = [
    'We are happy to inform you that your lost item has been successfully returned through CampusFind.',
  ];
  const sectionParagraphs = [
    'Your item has been handed back to you through the CampusFind Admin Office.',
    'Thank you for using CampusFind and cooperating with the verification and collection process.',
    'We are glad that our campus community could help reunite you with your belongings.',
    'You can view the completed tracking status in your CampusFind dashboard.',
  ];

  const rows = [
    { label: 'Report ID', value: reportId },
    { label: 'Item Name', value: ownerItem.itemName },
    { label: 'Reported Lost Location', value: ownerItem.location },
    { label: 'Return Date', value: returnDate },
  ];

  const html = renderEmailShell({
    subject: EMAIL_SUBJECTS.OWNER_RETURN,
    greetingName: ownerItem.studentName,
    introParagraphs,
    receiptTitle: 'Return Receipt',
    rows,
    statusLabel,
    statusVariant: 'success',
    sectionTitle: 'Return Confirmation',
    sectionParagraphs,
  });

  const text = [
    `Hello ${ownerItem.studentName},`,
    '',
    ...introParagraphs,
    '',
    'Return Receipt:',
    `- Report ID: ${reportId}`,
    `- Item Name: ${ownerItem.itemName}`,
    `- Reported Lost Location: ${ownerItem.location}`,
    `- Return Date: ${returnDate}`,
    `- Final Status: ${statusLabel}`,
    '',
    ...sectionParagraphs,
    '',
    'Best regards,',
    'Team CampusFind',
    'Campus Lost & Found Management System',
  ].join('\n');

  return { subject: EMAIL_SUBJECTS.OWNER_RETURN, html, text };
}

function buildFoundReturnContent(foundItem) {
  // Privacy guard: NEVER include owner name, email, phone, rollNo, or private verification details.
  const reportId = String(foundItem._id);
  const returnDate = formatEmailDate(foundItem.returnedAt || Date.now());
  const statusLabel = 'Returned Successfully';

  const introParagraphs = [
    'We are pleased to inform you that the item you reported through CampusFind has been successfully returned to its rightful owner.',
  ];
  const sectionParagraphs = [
    'Thank you for taking the time to report and hand over the found item to the CampusFind Admin Office.',
    'Your honesty, responsibility and willingness to help have made a positive difference in our campus community.',
    'Because of your contribution, another student has been reunited with their belongings.',
    'You can view the completed item tracking status in your CampusFind dashboard.',
    'Thank you for making our campus a better and more trustworthy place.',
  ];

  const rows = [
    { label: 'Report ID', value: reportId },
    { label: 'Item Name', value: foundItem.itemName },
    { label: 'Found Location', value: foundItem.location },
    { label: 'Return Date', value: returnDate },
  ];

  const html = renderEmailShell({
    subject: EMAIL_SUBJECTS.FINDER_RETURN,
    greetingName: foundItem.studentName,
    introParagraphs,
    receiptTitle: 'Item Update',
    rows,
    statusLabel,
    statusVariant: 'success',
    sectionTitle: 'Thank You',
    sectionParagraphs,
  });

  const text = [
    `Hello ${foundItem.studentName},`,
    '',
    ...introParagraphs,
    '',
    'Item Update:',
    `- Report ID: ${reportId}`,
    `- Item Name: ${foundItem.itemName}`,
    `- Found Location: ${foundItem.location}`,
    `- Return Date: ${returnDate}`,
    `- Final Status: ${statusLabel}`,
    '',
    ...sectionParagraphs,
    '',
    'Best regards,',
    'Team CampusFind',
    'Campus Lost & Found Management System',
  ].join('\n');

  return { subject: EMAIL_SUBJECTS.FINDER_RETURN, html, text };
}

/**
 * Sends a single transactional email via Brevo's official HTTP API.
 * Throws a safe, descriptive error (never containing API keys) on non-2xx responses.
 */
async function sendViaBrevo({
  toEmail,
  toName,
  subject,
  html,
  text,
  fetchImpl = global.fetch,
}) {
  const cfg = getBrevoConfig();
  if (!cfg.configured) {
    throw new Error(cfg.missingReason || 'Brevo email service is not configured.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetchImpl(BREVO_API_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': cfg.apiKey,
      },
      body: JSON.stringify({
        sender: {
          name: cfg.fromName,
          email: cfg.fromEmail,
        },
        to: [
          {
            email: toEmail,
            ...(toName ? { name: sanitizeHeaderValue(toName) } : {}),
          },
        ],
        subject: sanitizeHeaderValue(subject),
        htmlContent: html,
        textContent: text,
      }),
      signal: controller.signal,
    });

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      const apiMessage = body?.message || body?.code || `HTTP ${response.status}`;
      throw new Error(`Brevo API error (${response.status}): ${apiMessage}`);
    }

    return {
      messageId: body?.messageId || null,
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Atomic, idempotent email sender using Brevo Transactional Email API.
 * - Never sends duplicates if notifications.<key>.status is already "sent".
 * - Never throws on API errors; records "failed" status cleanly in MongoDB.
 */
async function dispatchTrackedEmail({
  item,
  notificationKey,
  content,
  fetchImpl,
  syncLegacyFlags = false,
}) {
  const recipient = sanitizeHeaderValue(item?.email).toLowerCase();
  if (!SIMPLE_EMAIL_REGEX.test(recipient)) {
    const reason = 'Invalid recipient email address.';
    await Item.findByIdAndUpdate(item._id, {
      $set: {
        [`notifications.${notificationKey}`]: {
          status: 'failed',
          sentAt: null,
          error: reason,
        },
        ...(syncLegacyFlags
          ? {
              confirmationEmailSent: false,
              confirmationEmailStatus: 'failed',
              confirmationEmailError: reason,
            }
          : {}),
      },
    });
    return {
      sent: false,
      status: 'failed',
      message: 'Report saved, but recipient email address is invalid.',
    };
  }

  // Atomic check: only proceed if not already sent
  const claimed = await Item.findOneAndUpdate(
    {
      _id: item._id,
      [`notifications.${notificationKey}.status`]: { $ne: 'sent' },
    },
    {
      $set: {
        [`notifications.${notificationKey}.status`]: 'pending',
        [`notifications.${notificationKey}.error`]: null,
      },
    },
    { new: true }
  );

  if (!claimed) {
    return {
      sent: true,
      status: 'sent',
      duplicatePrevented: true,
      message: 'Notification already sent for this report.',
    };
  }

  try {
    const result = await sendViaBrevo({
      toEmail: recipient,
      toName: item.studentName,
      subject: content.subject,
      html: content.html,
      text: content.text,
      fetchImpl,
    });

    const sentAt = new Date();
    await Item.findByIdAndUpdate(item._id, {
      $set: {
        [`notifications.${notificationKey}`]: {
          status: 'sent',
          sentAt,
          error: null,
        },
        ...(syncLegacyFlags
          ? {
              confirmationEmailSent: true,
              confirmationEmailStatus: 'sent',
              confirmationEmailError: null,
            }
          : {}),
      },
    });

    return {
      sent: true,
      status: 'sent',
      messageId: result.messageId,
      message: `Email receipt sent to ${recipient}.`,
    };
  } catch (err) {
    // Log safe message without exposing Brevo API keys or credentials
    const safeError = String(err?.message || 'Brevo delivery failed').slice(0, 240);
    console.error(`[Email Error] Report ${item._id} (${notificationKey}):`, safeError);

    await Item.findByIdAndUpdate(item._id, {
      $set: {
        [`notifications.${notificationKey}`]: {
          status: 'failed',
          sentAt: null,
          error: safeError,
        },
        ...(syncLegacyFlags
          ? {
              confirmationEmailSent: false,
              confirmationEmailStatus: 'failed',
              confirmationEmailError: safeError,
            }
          : {}),
      },
    });

    return {
      sent: false,
      status: 'failed',
      message: 'Report saved successfully, but email delivery failed.',
    };
  }
}

async function sendFoundItemSubmissionReceipt(item, options = {}) {
  return dispatchTrackedEmail({
    item,
    notificationKey: 'submissionReceipt',
    content: buildFoundSubmissionContent(item),
    syncLegacyFlags: true,
    ...options,
  });
}

async function sendLostItemSubmissionReceipt(item, options = {}) {
  return dispatchTrackedEmail({
    item,
    notificationKey: 'submissionReceipt',
    content: buildLostSubmissionContent(item),
    syncLegacyFlags: true,
    ...options,
  });
}

async function sendLostItemReturnReceipt(lostItem, options = {}) {
  return dispatchTrackedEmail({
    item: lostItem,
    notificationKey: 'ownerReturnReceipt',
    content: buildLostReturnContent(lostItem),
    ...options,
  });
}

async function sendFoundItemReturnConfirmation(foundItem, options = {}) {
  return dispatchTrackedEmail({
    item: foundItem,
    notificationKey: 'finderReturnReceipt',
    content: buildFoundReturnContent(foundItem),
    ...options,
  });
}

module.exports = {
  BREVO_API_URL,
  EMAIL_SUBJECTS,
  getBrevoConfig,
  buildFoundSubmissionContent,
  buildLostSubmissionContent,
  buildLostReturnContent,
  buildFoundReturnContent,
  sendViaBrevo,
  dispatchTrackedEmail,
  sendFoundItemSubmissionReceipt,
  sendLostItemSubmissionReceipt,
  sendLostItemReturnReceipt,
  sendFoundItemReturnConfirmation,
};
