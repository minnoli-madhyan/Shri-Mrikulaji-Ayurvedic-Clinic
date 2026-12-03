// Shared form checks used by booking, contact and sign-up forms.

/**
 * Reduce an Indian mobile number to its 10 digits.
 * Accepts "+91 98765 43210", "91-9876543210", "09876543210", "98765 43210".
 * Returns '' when it can't be read as one.
 */
export const indianMobile10 = (value) => {
  let d = String(value ?? '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
};

export const isValidIndianMobile = (value) => indianMobile10(value) !== '';

/**
 * Names in any script (Hindi, English, …) with spaces, dots, apostrophes and hyphens.
 * "राम शर्मा", "D'Souza", "Anne-Marie", "S. K. Gupta" are all valid.
 */
export const isValidPersonName = (value) => /^[\p{L}\p{M}\s.'-]+$/u.test(String(value ?? '').trim());
