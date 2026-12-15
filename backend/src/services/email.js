export async function sendLoginOtpEmail({ apiKey, from, to, code, expiresMinutes = 10 }) {
  if (!apiKey || !from) {
    const error = new Error('Email OTP is not configured. Set RESEND_API_KEY and EMAIL_FROM in the backend environment.');
    error.code = 'EMAIL_NOT_CONFIGURED';
    error.status = 503;
    throw error;
  }

  let response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: 'Your LIFEOS sign-in verification code',
        text: `Your LIFEOS verification code is ${code}. It expires in ${expiresMinutes} minutes. If you did not request this code, you can ignore this email.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#172033"><h1 style="margin:0 0 12px">LIFEOS sign-in</h1><p>Use this one-time verification code to finish signing in.</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px 22px;background:#f2f0ff;border-radius:12px;display:inline-block">${code}</div><p>This code expires in ${expiresMinutes} minutes. If you did not request it, ignore this email.</p><p style="color:#68738a;font-size:12px">LIFEOS will never ask you to share this code with anyone.</p></div>`
      })
    });
  } catch {
    const error = new Error('Email delivery is temporarily unavailable. Please try again.');
    error.code = 'EMAIL_DELIVERY_FAILED';
    error.status = 502;
    throw error;
  }

  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    const error = new Error(detail.message || 'Unable to deliver the verification email. Please try again.');
    error.code = 'EMAIL_DELIVERY_FAILED';
    error.status = 502;
    throw error;
  }
  return response.json().catch(() => ({}));
}
