import nodemailer from "nodemailer";

function getTransport() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) return null;

  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

export async function sendReminderEmail({
  to,
  firstName,
  challengeName,
  dayNumber,
  morningRoutine,
  appUrl,
}: {
  to: string;
  firstName: string;
  challengeName: string;
  dayNumber: number;
  morningRoutine: string;
  appUrl: string;
}): Promise<boolean> {
  const transport = getTransport();
  if (!transport) {
    console.warn("[email] SMTP_USER / SMTP_PASS not set — skipping email to", to);
    return false;
  }

  const fromName = "Lola Natural Skincare";
  const fromAddr = process.env.SMTP_USER!;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: Georgia, serif; background: #f5f0eb; margin: 0; padding: 0; }
    .container { max-width: 560px; margin: 32px auto; background: #fff; border-radius: 16px; overflow: hidden; }
    .header { background: #4a7c59; color: #fff; padding: 32px; text-align: center; }
    .header h1 { font-size: 28px; margin: 0 0 4px; font-weight: normal; }
    .header p { margin: 0; opacity: 0.85; font-style: italic; }
    .body { padding: 32px; }
    .body h2 { font-size: 20px; margin: 0 0 16px; color: #2d2d2d; }
    .routine { background: #f5f0eb; border-radius: 12px; padding: 16px; margin-bottom: 20px; }
    .routine p { margin: 0; color: #555; line-height: 1.6; font-size: 15px; }
    .cta { display: block; text-align: center; background: #4a7c59; color: #fff; text-decoration: none; padding: 14px 28px; border-radius: 50px; font-size: 15px; margin: 24px 0; }
    .footer { border-top: 1px solid #eee; padding: 20px 32px; text-align: center; font-size: 12px; color: #aaa; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Lola Natural Skincare</h1>
      <p>Your daily skin reminder</p>
    </div>
    <div class="body">
      <h2>Good morning, ${firstName}! 🌿</h2>
      <p>Today is <strong>Day ${dayNumber}</strong> of your <em>${challengeName}</em>. Your skin is worth it!</p>
      <div class="routine">
        <p><strong>☀️ Morning Routine:</strong><br />${morningRoutine}</p>
      </div>
      <a href="${appUrl}/challenges" class="cta">Open Today's Full Routine</a>
      <p style="font-size: 13px; color: #888;">Consistency is the secret to glowing skin. Keep going — you're doing amazing!</p>
    </div>
    <div class="footer">
      <p>You're receiving this because you opted in to daily reminders on SkinSync.</p>
      <p>To stop reminders, visit your Dashboard and turn off <em>Daily Reminders</em>.</p>
    </div>
  </div>
</body>
</html>`;

  try {
    await transport.sendMail({
      from: `"${fromName}" <${fromAddr}>`,
      to,
      subject: `Day ${dayNumber}: ${challengeName} — Your morning reminder 🌿`,
      html,
    });
    return true;
  } catch (err) {
    console.error("[email] Failed to send to", to, err);
    return false;
  }
}
