import env from '../config/env.js';

/**
 * Converts any phone number into WhatsApp's click-to-chat format
 * (country code + number, digits only). Pakistani local numbers are
 * converted to +92 automatically.
 */
export function toWhatsAppDigits(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length >= 10) digits = `92${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith('3')) digits = `92${digits}`;

  return digits;
}

export function buildWhatsAppLink(phone, text = '') {
  const digits = toWhatsAppDigits(phone);
  if (!digits) return '';
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${query}`;
}

function formatMoney(value) {
  return `Rs ${Number(value || 0).toLocaleString('en-US')}`;
}

function formatOrderTime(date = new Date()) {
  try {
    return new Date(date).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(date);
  }
}

/** Builds the new-order message sent to the shop owner on WhatsApp. */
export function buildOwnerOrderMessage(order) {
  const customer = order.customer || {};
  const items = Array.isArray(order.items) ? order.items : [];
  const totals = order.totals || {};
  const isPickup = customer.deliveryType === 'pickup';

  const itemLines = items.map((item) => {
    const qty = Number(item.qty) || 1;
    const name = item.name || 'Item';
    const size = item.size ? ` (${item.size})` : '';
    return `${qty}x ${name}${size}`;
  });

  const customerChat = toWhatsAppDigits(customer.phone);
  const openChatLink = customerChat ? `https://wa.me/${customerChat}` : '';

  const lines = [
    `*NEW ORDER – ${order.id || ''}*`,
    '',
    `Customer: ${customer.name || '-'}`,
    `Phone: ${customer.phone || '-'}`,
  ];

  if (openChatLink) {
    lines.push(`*Open Chat:* ${openChatLink}`);
  }

  lines.push('');
  lines.push(`*Order:* ${itemLines.length ? itemLines.join(', ') : '-'}`);

  if (customer.notes) {
    lines.push(`*Note:* ${customer.notes}`);
  }

  lines.push('');
  if (isPickup) {
    lines.push(`*Pickup:* ${customer.address || 'Pickup from store'}`);
  } else {
    lines.push(`*Delivery Address:* ${customer.address || '-'}`);
  }
  lines.push(`*Payment:* ${customer.payment || 'Cash on Delivery'}`);

  const breakdownParts = [
    `Subtotal: ${formatMoney(totals.subtotal)}`,
  ];
  if (Number(totals.discount || 0) > 0) {
    breakdownParts.push(`Discount: -${formatMoney(totals.discount)}`);
  }
  breakdownParts.push(`Tax: ${formatMoney(totals.tax)}`);
  if (!isPickup) {
    breakdownParts.push(`Delivery: ${formatMoney(totals.delivery)}`);
  }

  lines.push('');
  lines.push(`*Total Amount: ${formatMoney(totals.total)}*`);
  lines.push(`(${breakdownParts.join(' | ')})`);
  lines.push('');
  lines.push('Please check and accept the order through the Admin Dashboard.');
  lines.push('');
  lines.push('Thank you!');

  return lines.join('\n');
}

/** The WhatsApp number that should receive new order alerts. */
export function resolveRecipient(settings = {}) {
  return String(
    settings.whatsappNumber ||
      env.ownerWhatsappNumber ||
      env.callmebotPhone ||
      env.metaWhatsappRecipient ||
      '',
  ).trim();
}

export function whatsappConfigStatus(settings = {}) {
  const provider = String(env.whatsappProvider || 'console').toLowerCase();
  const recipient = resolveRecipient(settings);

  return {
    provider,
    recipient,
    configured:
      Boolean(recipient) &&
      ((provider === 'callmebot' && Boolean(env.callmebotApiKey)) ||
        (provider === 'greenapi' &&
          Boolean(env.greenapiIdInstance) &&
          Boolean(env.greenapiApiTokenInstance)) ||
        (provider === 'meta' &&
          Boolean(env.metaWhatsappToken) &&
          Boolean(env.metaWhatsappPhoneNumberId))),
  };
}

/**
 * Sends one text message to the owner's WhatsApp using the provider set in .env.
 * Never throws — the caller decides how to show the result.
 */
export async function sendWhatsAppText(recipient, message, settings = {}) {
  const provider = String(env.whatsappProvider || 'console').toLowerCase();
  const to = String(recipient || resolveRecipient(settings) || '').trim();

  if (!to) {
    return {
      ok: false,
      provider: 'none',
      error: 'Owner WhatsApp number is not set. Add it in the admin dashboard.',
      sentAt: null,
    };
  }

  try {
    if (provider === 'callmebot') {
      if (!env.callmebotApiKey) {
        return {
          ok: false,
          provider,
          error:
            'CallMeBot API key is missing. Add CALLMEBOT_API_KEY in the backend .env file.',
          sentAt: null,
        };
      }

      const phone = toWhatsAppDigits(env.callmebotPhone || to);
      const url =
        'https://api.callmebot.com/whatsapp.php' +
        `?phone=${encodeURIComponent(phone)}` +
        `&text=${encodeURIComponent(message)}` +
        `&apikey=${encodeURIComponent(env.callmebotApiKey)}`;

      const res = await fetch(url, { method: 'GET' });
      const text = await res.text().catch(() => '');
      if (!res.ok) {
        throw new Error(`CallMeBot error (${res.status}): ${text.slice(0, 200)}`);
      }
      return { ok: true, provider: 'callmebot', error: '', sentAt: new Date() };
    }

    if (provider === 'greenapi') {
      if (!env.greenapiIdInstance || !env.greenapiApiTokenInstance) {
        return {
          ok: false,
          provider,
          error:
            'Green API is not configured. Add GREENAPI_ID_INSTANCE and GREENAPI_API_TOKEN_INSTANCE in the backend .env file.',
          sentAt: null,
        };
      }

      const baseUrl = String(env.greenapiApiUrl || 'https://api.green-api.com').replace(
        /\/+$/,
        '',
      );
      const url =
        `${baseUrl}/waInstance${encodeURIComponent(env.greenapiIdInstance)}` +
        `/sendMessage/${encodeURIComponent(env.greenapiApiTokenInstance)}`;
      const chatId = `${toWhatsAppDigits(to)}@c.us`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId, message }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.message || data?.error || `Green API error (${res.status})`,
        );
      }
      return {
        ok: Boolean(data?.idMessage),
        provider: 'greenapi',
        error: data?.idMessage ? '' : 'Green API did not return a message id.',
        sentAt: new Date(),
      };
    }

    if (provider === 'meta') {
      if (!env.metaWhatsappToken || !env.metaWhatsappPhoneNumberId) {
        return {
          ok: false,
          provider,
          error:
            'WhatsApp Cloud API is not configured. Add META_WHATSAPP_TOKEN and META_WHATSAPP_PHONE_NUMBER_ID in .env.',
          sentAt: null,
        };
      }

      const metaTo = toWhatsAppDigits(env.metaWhatsappRecipient || to);
      const url = `https://graph.facebook.com/v20.0/${encodeURIComponent(
        env.metaWhatsappPhoneNumberId,
      )}/messages`;

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.metaWhatsappToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: metaTo,
          type: 'text',
          text: { preview_url: false, body: message },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error?.message || `WhatsApp Cloud API error (${res.status})`);
      }
      return { ok: true, provider: 'meta', error: '', sentAt: new Date() };
    }

    // Dev / not configured yet: print the message in the server log so the
    // order details are never lost, and keep the wa.me link available.
    console.log('\n[WhatsApp][DEV] Message for', to, '\n');
    console.log(message);
    console.log('');
    console.log('[WhatsApp][DEV] Open this link to send it manually:', buildWhatsAppLink(to, message));
    console.log('');
    return {
      ok: false,
      provider: 'console',
      error:
        'Automatic WhatsApp delivery is not configured. The message was logged on the server. Set WHATSAPP_PROVIDER=greenapi (or callmebot/meta) with your credentials to receive orders automatically.',
      sentAt: null,
    };
  } catch (error) {
    console.error('[WhatsApp] Could not send message:', error.message);
    return {
      ok: false,
      provider,
      error: error.message || 'Could not send the WhatsApp message.',
      sentAt: null,
    };
  }
}

/**
 * Sends the full order details to the owner's WhatsApp.
 * Never throws — order placement must succeed even if WhatsApp is offline.
 */
export async function sendOwnerOrderAlert(order, settings = {}) {
  const recipient = resolveRecipient(settings);
  const message = buildOwnerOrderMessage(order);
  return sendWhatsAppText(recipient, message, settings);
}

/** Sends a small test message so the owner can verify WhatsApp setup. */
export async function sendTestWhatsApp(settings = {}) {
  const recipient = resolveRecipient(settings);
  const ownerName = settings.whatsappName || settings.storeName || 'there';
  const message = [
    `Hi ${ownerName}!`,
    '',
    'This is a test message from your HotShot Caffeine website.',
    'New customer orders will arrive on this WhatsApp number with the customer name, phone, address and full order details.',
    '',
    `Time: ${formatOrderTime(new Date())}`,
  ].join('\n');

  return sendWhatsAppText(recipient, message, settings);
}
