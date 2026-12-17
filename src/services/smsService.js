import env from '../config/env.js';

function normalizePkPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('92') && digits.length >= 12) return `+${digits}`;
  if (digits.startsWith('0') && digits.length >= 10) return `+92${digits.slice(1)}`;
  if (digits.length === 10) return `+92${digits}`; // e.g. 3xxxxxxxxx
  if (String(phone || '').trim().startsWith('+')) return `+${digits}`;
  return `+${digits}`;
}

export function getSmsProviderName() {
  if (env.smsProvider === 'textbee' && env.textbeeApiKey) return 'textbee';
  return 'console';
}

export async function sendOtpSms({ phone, code, name }) {
  const to = normalizePkPhone(phone);
  const message = `Your HotShot Caffeine login OTP is ${code}. This code expires in 10 minutes. Do not share it with anyone.`;

  const provider = getSmsProviderName();

  if (provider === 'textbee') {
    const base = (env.textbeeBaseUrl || 'https://api.textbee.dev/api/v1').replace(/\/+$/, '');
    const url = `${base}/gateway/send-sms`;
    const payload = {
      recipients: [to],
      message,
      ...(env.textbeeDeviceId ? { deviceId: env.textbeeDeviceId } : {}),
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'x-api-key': env.textbeeApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data?.message || data?.error || `SMS provider error (${res.status})`);
      err.status = res.status;
      err.details = data;
      throw err;
    }

    return { ok: true, provider: 'textbee', to, data };
  }

  // Dev fallback: no real SMS sent, OTP is logged to server console.
  console.log(`[OTP][DEV] To: ${to} | Name: ${name || ''} | OTP: ${code}`);
  return { ok: true, provider: 'console', to, devCode: env.nodeEnv === 'production' ? undefined : code };
}
