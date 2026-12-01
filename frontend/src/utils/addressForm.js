// Delivery address form: empty value, client-side checks that mirror the backend's
// AddressRequest rules, and the request body.

export const ADDRESS_FIELDS = ['label', 'street', 'city', 'state', 'pincode', 'landmark']

export const EMPTY_ADDRESS = {
  label: 'Home',
  street: '',
  city: '',
  state: '',
  pincode: '',
  landmark: '',
  defaultAddress: false,
}

/** Field -> message for everything wrong; empty object when the form is valid. */
export function validateAddress(form) {
  const errors = {}
  if (!form.street?.trim()) errors.street = 'Street is required'
  else if (form.street.trim().length > 200) errors.street = 'At most 200 characters'
  if (!form.city?.trim()) errors.city = 'City is required'
  if (!form.state?.trim()) errors.state = 'State is required'
  if (!/^\d{6}$/.test(form.pincode?.trim() || '')) errors.pincode = 'Pincode must be 6 digits'
  if ((form.label || '').length > 30) errors.label = 'At most 30 characters'
  if ((form.landmark || '').length > 100) errors.landmark = 'At most 100 characters'
  return errors
}

/** Body for POST/PUT /api/addresses. */
export function toAddressRequest(form) {
  return {
    label: form.label?.trim() || null,
    street: form.street.trim(),
    city: form.city.trim(),
    state: form.state.trim(),
    pincode: form.pincode.trim(),
    landmark: form.landmark?.trim() || null,
    defaultAddress: Boolean(form.defaultAddress),
  }
}

/** Form value from an AddressResponse, for editing. */
export function fromAddressResponse(address) {
  return {
    label: address.label || '',
    street: address.street || '',
    city: address.city || '',
    state: address.state || '',
    pincode: address.pincode || '',
    landmark: address.landmark || '',
    defaultAddress: Boolean(address.defaultAddress),
  }
}
