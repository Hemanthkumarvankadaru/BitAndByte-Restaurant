/** New staff accounts start with a made-up `.local` address, which can never receive email. */
export function isPlaceholderEmail(email) {
  return /\.local$/i.test((email || '').trim())
}
