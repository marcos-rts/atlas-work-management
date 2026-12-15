import { env } from "../config/env.js";

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) {
    if (env.NODE_ENV !== "production") {
      console.info(`[atlas-api] Development password reset link: ${resetUrl}`);
      return;
    }
    throw new Error("Password reset email provider is not configured");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [email],
      subject: "Redefina sua senha do Atlas",
      text: `Use este link em até 30 minutos para redefinir sua senha: ${resetUrl}`,
      html: `<p>Foi solicitada uma redefinição de senha para sua conta Atlas.</p><p><a href="${resetUrl}">Redefinir senha</a></p><p>O link expira em 30 minutos. Se você não pediu essa alteração, ignore este e-mail.</p>`,
    }),
  });
  if (!response.ok) {
    const providerError = await response.text();
    throw new Error(`Password reset email provider returned ${response.status}: ${providerError}`);
  }
}
