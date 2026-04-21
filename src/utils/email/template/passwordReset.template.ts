export const sendPasswordResetMailTemplate = (
  name: string,
  resetLink: string,
) => {
  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 24px;">
      <h2 style="margin-bottom: 16px; color: #111827;">Reset Your Password</h2>
      <p>Hi ${name},</p>
      <p>We received a request to reset your password. Click the button below to continue.</p>
      <p style="margin: 24px 0;">
        <a
          href="${resetLink}"
          target="_blank"
          style="display: inline-block; padding: 12px 20px; background-color: #111827; color: #ffffff; text-decoration: none; border-radius: 8px;"
        >
          Reset Password
        </a>
      </p>
      <p>If the button does not work, copy and paste this link into your browser:</p>
      <p><a href="${resetLink}" target="_blank">${resetLink}</a></p>
      <p>This link will expire soon. If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `;
};
