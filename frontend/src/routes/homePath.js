/** Where each role starts after login, or lands when it opens a page meant for someone else. */
export function homePathFor(role) {
  if (role === 'ADMIN') return '/admin/dashboard'
  if (role === 'KITCHEN') return '/kitchen'
  return '/'
}

/** Can this role open this path? Used to honour a login "return to" path only when it makes sense. */
export function canRoleOpen(role, pathname = '/') {
  if (pathname.startsWith('/admin')) return role === 'ADMIN'
  if (pathname.startsWith('/kitchen')) return role === 'KITCHEN' || role === 'ADMIN'
  if (/^\/(cart|checkout|orders|payment-test)(\/|$)/.test(pathname)) return role === 'CUSTOMER'
  return true
}
