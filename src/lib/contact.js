// Single source of truth for the clinic's public contact details.
// Change the numbers here and every button on the site follows.

export const CLINIC_PHONE = '+919759991759';            // tel: links
export const CLINIC_PHONE_DISPLAY = '+91 97599 91759';  // shown to visitors
export const CLINIC_WHATSAPP = '919759991759';          // wa.me format: country code, no "+"

export const whatsappLink = (message = '') =>
  `https://wa.me/${CLINIC_WHATSAPP}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
