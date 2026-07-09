type EmailPayload = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

function fromAddress(): string {
  const from =
    process.env.MAILERSEND_FROM_EMAIL ??
    process.env.SENDGRID_FROM_EMAIL ??
    "";
  return from.trim();
}

function apiKey(): string {
  return (
    process.env.MAILERSEND_API_KEY ??
    process.env.SENDGRID_API_KEY ??
    ""
  ).trim();
}

function fromName(): string {
  return process.env.MAIL_FROM_NAME?.trim() || "FreshBooked";
}

async function sendViaMailerSend(key: string, from: string, payload: EmailPayload) {
  const res = await fetch("https://api.mailersend.com/v1/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      from: { email: from, name: fromName() },
      to: [{ email: payload.to }],
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`MailerSend ${res.status}: ${body.slice(0, 300)}`);
  }
}

async function sendViaSendGrid(key: string, from: string, payload: EmailPayload) {
  const sgMail = (await import("@sendgrid/mail")).default;
  sgMail.setApiKey(key);
  await sgMail.send({
    to: payload.to,
    from: { email: from, name: fromName() },
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
  });
}

export async function sendTransactionalEmail(payload: EmailPayload) {
  const key = apiKey();
  const from = fromAddress();

  if (!key || !from) {
    throw new Error(
      "Email not configured. Set MAILERSEND_API_KEY + MAILERSEND_FROM_EMAIL (or SENDGRID_*).",
    );
  }

  if (key.startsWith("mlsn.")) {
    await sendViaMailerSend(key, from, payload);
    return;
  }

  if (key.startsWith("SG.")) {
    await sendViaSendGrid(key, from, payload);
    return;
  }

  throw new Error(
    "Unrecognized email API key. MailerSend keys start with mlsn.; SendGrid keys start with SG.",
  );
}

export function logEmailToConsole(to: string, subject: string, text: string) {
  console.info(`[FreshBooked email → ${to}] ${subject}\n${text}`);
}
