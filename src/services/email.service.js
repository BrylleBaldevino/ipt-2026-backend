const nodemailer = require('nodemailer');

let transporter;

async function getTransporter() {
  if (transporter) return transporter;

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.ethereal.email',
      port: parseInt(process.env.SMTP_PORT) || 587,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  } else {
    const testAccount = await nodemailer.createTestAccount();
    console.log('\n📧  Ethereal test account created:');
    console.log('   User:', testAccount.user);
    console.log('   Pass:', testAccount.pass);
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  }
  return transporter;
}

async function sendEmail({ to, subject, html }) {
  const transport = await getTransporter();
  const info = await transport.sendMail({
    from: process.env.EMAIL_FROM || '"Auth System" <noreply@authsystem.dev>',
    to, subject, html,
  });
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) console.log('📬  Email preview:', previewUrl);
  return info;
}

async function sendVerificationEmail(account, origin, token) {
  const verifyUrl = `${origin}/account/verify-email?token=${token}`;
  await sendEmail({
    to: account.email,
    subject: 'Verify your email address',
    html: `
      <div style="font-family:sans-serif;max-width:500px;margin:auto">
        <h2>Email Verification</h2>
        <p>Hi <strong>${account.firstName}</strong>,</p>
        <p>Click the button below to verify your email:</p>
        <a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:6px;text-decoration:none;font-weight:600">
          Verify Email
        </a>
        <p style="margin-top:16px;color:#555">Or paste: <a href="${verifyUrl}">${verifyUrl}</a></p>
      </div>
    `,
  });
}

async function sendPasswordResetEmail(account, origin, token) {
  const resetUrl = `${origin}/account/reset-password?token=${token}`;
  await sendEmail({
    to: account.email,
    subject: 'Reset your password',
    html: `
      <div style="font-family:sans-serif;max-width:500px;margin:auto">
        <h2>Password Reset</h2>
        <p>Hi <strong>${account.firstName}</strong>,</p>
        <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:6px;text-decoration:none;font-weight:600">
          Reset Password
        </a>
        <p style="margin-top:16px;color:#555">Link: <a href="${resetUrl}">${resetUrl}</a></p>
      </div>
    `,
  });
}

module.exports = { sendVerificationEmail, sendPasswordResetEmail, sendEmail };