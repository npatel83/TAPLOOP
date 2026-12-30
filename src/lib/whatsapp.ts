interface SendWhatsAppParams {
  toPhone: string;
  message: string;
}

export async function sendWhatsAppMessage({ toPhone, message }: SendWhatsAppParams): Promise<boolean> {
  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const formattedPhone = toPhone.startsWith('91') ? toPhone : `91${toPhone}`;

  if (!token || !phoneNumberId) {
    console.log(`\n[WHATSAPP MOCK] To: +${formattedPhone} | ${message}\n`);
    return true;
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'text',
        text: { body: message },
      }),
    });
    return res.ok;
  } catch (err) {
    console.error('WhatsApp dispatch failed:', err);
    return false;
  }
}
