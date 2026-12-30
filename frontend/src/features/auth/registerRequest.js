// Register form: steps, client-side checks that mirror the backend (dto/auth/AuthDtos.java),
// the POST /api/auth/register body, and mapping server field errors back to the form.
// The backend (RegisterRequest) expects the first delivery address nested under `address`.

export const REGISTER_STEPS = [
  { label: 'Account', fields: ['fullName', 'username', 'email', 'phone', 'password'] },
  { label: 'About you', fields: ['age', 'gender'] },
  { label: 'Delivery address', fields: ['street', 'city', 'state', 'pincode', 'landmark'] },
]

const FORM_FIELDS = REGISTER_STEPS.flatMap((step) => step.fields)

export const EMPTY_REGISTER_FORM = {
  fullName: '',
  username: '',
  email: '',
  phone: '',
  password: '',
  age: '',
  gender: '',
  street: '',
  city: '',
  state: '',
  pincode: '',
  landmark: '',
}

const CHECKS = {
  fullName: (v) => (v.trim().length < 2 ? 'Enter your full name' : v.trim().length > 100 ? 'At most 100 characters' : null),
  username: (v) => (/^[a-zA-Z0-9_.]{3,50}$/.test(v.trim()) ? null : '3 to 50 letters, digits, dots or underscores'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : 'Enter a valid email address'),
  phone: (v) => (/^[6-9]\d{9}$/.test(v.trim()) ? null : 'Enter a valid 10-digit Indian mobile number'),
  password: (v) => (/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/.test(v) ? null : '8 to 64 characters with a letter and a digit'),
  age: (v) => {
    const n = Number(v)
    return v === '' || !Number.isInteger(n) || n < 13 || n > 120 ? 'Age must be between 13 and 120' : null
  },
  gender: (v) => (v ? null : 'Choose an option'),
  street: (v) => (!v.trim() ? 'Street is required' : v.trim().length > 200 ? 'At most 200 characters' : null),
  city: (v) => (v.trim() ? null : 'City is required'),
  state: (v) => (v.trim() ? null : 'State is required'),
  pincode: (v) => (/^\d{6}$/.test(v.trim()) ? null : 'Pincode must be 6 digits'),
  landmark: (v) => (v.length > 100 ? 'At most 100 characters' : null),
}

/** The problem with one value, or null. Also used by the forgot and reset password pages. */
export function checkField(field, value) {
  return CHECKS[field](value)
}

/** Field -> message for the given step; empty object when the step is valid. */
export function validateStep(stepIndex, form) {
  const errors = {}
  for (const field of REGISTER_STEPS[stepIndex].fields) {
    const message = CHECKS[field]?.(form[field] ?? '')
    if (message) errors[field] = message
  }
  return errors
}

/** Index of the first step that has one of these fields, or -1. */
export function firstStepWithError(errors) {
  return REGISTER_STEPS.findIndex((step) => step.fields.some((field) => errors[field]))
}

export function toRegisterRequest(form) {
  return {
    username: form.username.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    password: form.password,
    fullName: form.fullName.trim(),
    age: form.age === '' ? null : Number.parseInt(form.age, 10),
    gender: form.gender || null,
    address: {
      label: 'Home',
      street: form.street.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
      landmark: form.landmark.trim() || null,
    },
  }
}

// Address errors arrive as `address.street` and so on. Errors with no matching input are
// returned in `unmatched` so the page can still show them.
export function mapFieldErrors(fieldErrors) {
  const mapped = {}
  const unmatched = []
  fieldErrors.forEach(({ field, message }) => {
    const name = (field || '').replace(/^address\./, '')
    if (FORM_FIELDS.includes(name)) {
      mapped[name] = message
    } else {
      unmatched.push(field ? `${field}: ${message}` : message)
    }
  })
  return { mapped, unmatched }
}
