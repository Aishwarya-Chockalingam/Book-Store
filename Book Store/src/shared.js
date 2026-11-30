// Logic shared by the browser (cart/checkout UI) and the API server.
// The server is the authority: it recomputes totals and re-validates addresses.

export const TAX_RATE = 0.12
export const MAX_QTY = 10
export const MAX_REVIEW = 100
// Demo coupon: flat discount applied to the order.
export const COUPON_CODE = 'BOOK100'
export const COUPON_AMOUNT = 100

// lines: [{ price, qty }]. Returns whole-rupee amounts.
export function computeTotals(lines, coupon = '') {
  const price = lines.reduce((sum, l) => sum + l.price * l.qty, 0)
  const tax = Math.round(price * TAX_RATE)
  const couponApplied = typeof coupon === 'string' && coupon.trim().toUpperCase() === COUPON_CODE
  const discount = couponApplied ? Math.min(COUPON_AMOUNT, price) : 0
  return { price, tax, discount, total: price + tax - discount, couponApplied }
}

export const ADDRESS_MAX = {
  firstName: 50,
  lastName: 50,
  address: 150,
  email: 100,
  city: 60,
  pin: 6,
  countryCode: 4,
  phone: 10,
  state: 60,
  country: 20,
}

// Keep only known fields, as length-capped strings.
export function cleanAddress(raw) {
  const out = {}
  for (const [key, max] of Object.entries(ADDRESS_MAX)) {
    const v = raw?.[key]
    out[key] = typeof v === 'string' ? v.slice(0, max) : ''
  }
  return out
}

export function validateAddress(a) {
  const errors = {}
  if (!a.firstName.trim()) errors.firstName = 'Enter first name'
  if (!a.lastName.trim()) errors.lastName = 'Enter last name'
  if (!a.address.trim()) errors.address = 'Enter your address'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email)) errors.email = 'Enter a valid e-mail'
  if (!a.city.trim()) errors.city = 'Enter city'
  if (!/^\d{6}$/.test(a.pin)) errors.pin = 'Enter a 6-digit pin'
  if (!/^\d{10}$/.test(a.phone)) errors.phone = 'Enter a 10-digit number'
  if (!a.state.trim()) errors.state = 'Enter state'
  if (a.countryCode !== '+91') errors.countryCode = 'Unsupported country code'
  if (a.country !== 'India') errors.country = 'Unsupported country'
  return errors
}
