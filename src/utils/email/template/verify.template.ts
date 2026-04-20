export const verifyEmailTemplate = (name: string, verificationLink: string) => {
  return `
    <p>Hi ${name},</p>
    <p>Please click the link below to verify your email address:</p>
    <a href="${verificationLink}" target="_blank">Verify Email</a>
    <p>If you didn't request this, please ignore this email.</p>
  `;
};
