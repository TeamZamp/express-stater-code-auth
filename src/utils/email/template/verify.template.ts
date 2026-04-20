export const sendVerificationMailTemplate = (
  name: string,
  verificationLink: string,
) => {
  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 24px;">
      <h2 style="margin-bottom: 16px; color: #111827;">Verify Your Email</h2>
      <p>Hi ${name},</p>
      <p>Thanks for signing up. Please confirm your email address by clicking the button below.</p>
      <p style="margin: 24px 0;">
        <a
          href="${verificationLink}"
          target="_blank"
          style="display: inline-block; padding: 12px 20px; background-color: #111827; color: #ffffff; text-decoration: none; border-radius: 8px;"
        >
          Verify Email
        </a>
      </p>
      <p>If the button does not work, copy and paste this link into your browser:</p>
      <p><a href="${verificationLink}" target="_blank">${verificationLink}</a></p>
      <p>If you did not create this account, you can safely ignore this email.</p>
    </div>
  `;
};
