// Helpers for the backend's standard error body:
// { success:false, status, error, message, fieldErrors:[{field, message}] }

/** The user-facing message of an axios error, or the fallback. */
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || fallback
}

/** The machine-readable code, e.g. RAZORPAY_NOT_CONFIGURED. */
export function errorCode(err) {
  return err?.response?.data?.error
}

/**
 * Splits fieldErrors into those that match an input on the form and the rest.
 * `prefix` strips nested names such as `address.street` -> `street`.
 */
export function splitFieldErrors(err, formFields, prefix = '') {
  const mapped = {}
  const unmatched = []
  for (const { field, message } of err?.response?.data?.fieldErrors || []) {
    const name = prefix && field?.startsWith(prefix) ? field.slice(prefix.length) : field
    if (formFields.includes(name)) {
      mapped[name] = message
    } else {
      unmatched.push(field ? `${field}: ${message}` : message)
    }
  }
  return { mapped, unmatched }
}
