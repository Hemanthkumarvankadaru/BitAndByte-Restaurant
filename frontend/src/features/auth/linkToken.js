/** The token of an emailed link: `/reset-password#token=abc` -> `abc`. Empty when it is missing. */
export function tokenFromHash(hash) {
  return new URLSearchParams(hash.replace(/^#/, '')).get('token') || ''
}
