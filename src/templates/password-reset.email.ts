import { passwordResetLifetimeMs } from "../config";

const expiresInMinutes = passwordResetLifetimeMs / 60_000;
const subject = "Reset your User Management password";
const introduction = "We received a request to reset the password for your User Management account.";
const expiry = `This link expires ${expiresInMinutes} minutes after your request and can be used once.`;
const signIn = "After resetting your password, sign in again with your new password.";
const ignore = "If you didn't request this, you can ignore this email. Your password will stay the same.";

export function passwordResetEmail(resetUrl: string) {
    const escapedUrl = resetUrl
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    return {
        subject,
        text: [
            "Hi,",
            introduction,
            "Reset your password:\n" + resetUrl,
            expiry + " " + signIn,
            ignore,
            "User Management"
        ].join("\n\n"),
        html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${subject}</title>
</head>
<body style="margin:0;background-color:#f4f6fa;font-family:Arial,sans-serif;color:#172033">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f6fa">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #dbe2ee;border-radius:12px">
        <tr><td style="padding:28px;font-size:16px;line-height:1.55">
          <p style="margin:0 0 16px;font-size:14px;font-weight:bold;color:#475569">User Management</p>
          <h1 style="margin:0 0 16px;font-size:25px;line-height:1.25">Reset your password</h1>
          <p style="margin:0 0 16px">Hi,</p>
          <p style="margin:0 0 24px">${introduction}</p>
          <p style="margin:0 0 24px">
            <a href="${escapedUrl}" style="display:inline-block;padding:12px 20px;border-radius:6px;background-color:#1746a2;color:#ffffff;font-weight:bold;text-decoration:none">Reset password</a>
          </p>
          <p style="margin:0 0 16px">${expiry} ${signIn}</p>
          <p style="margin:0">${ignore}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
    };
}
