import { useState } from 'react'
import { BOOKS } from './books.js'
import BookCover from './BookCover.jsx'
import NavBar from './NavBar.jsx'
import { COUPON_AMOUNT, COUPON_CODE, MAX_QTY, computeTotals, validateAddress } from './shared.js'
import './Store.css'

const EMPTY_ADDRESS = {
  firstName: '',
  lastName: '',
  address: '',
  email: '',
  city: '',
  pin: '',
  countryCode: '+91',
  phone: '',
  state: '',
  country: 'India',
}

function Field({ id, label, value, error, onChange, placeholder, maxLength, type = 'text', autoComplete, inputMode }) {
  return (
    <div className="cart-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        value={value}
        aria-invalid={Boolean(error)}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && (
        <span className="cart-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

function Cart({
  cart,
  quantities,
  savedAddress,
  bookId,
  onQuantity,
  onRemove,
  onCheckout,
  onOpenBook,
  onHome,
  onCart,
  onOrders,
  onLogout,
}) {
  const [address, setAddress] = useState(EMPTY_ADDRESS)
  const [errors, setErrors] = useState({})
  const [useSaved, setUseSaved] = useState(false)
  const [couponInput, setCouponInput] = useState('')
  const [couponApplied, setCouponApplied] = useState(false)
  const [couponMessage, setCouponMessage] = useState('')

  const items = cart
    .map((id) => ({ book: BOOKS.find((b) => b.id === id), qty: quantities[id] ?? 1 }))
    .filter((i) => i.book)

  const itemCount = items.reduce((n, i) => n + i.qty, 0)
  const { price, tax, discount, total } = computeTotals(
    items.map((i) => ({ price: i.book.price, qty: i.qty })),
    couponApplied ? couponInput : '',
  )

  const update = (key) => (value) => setAddress((a) => ({ ...a, [key]: value }))

  const toggleSaved = (checked) => {
    setUseSaved(checked)
    if (checked && savedAddress) setAddress(savedAddress)
    if (!checked) setAddress(EMPTY_ADDRESS)
    setErrors({})
  }

  const applyCoupon = () => {
    if (couponInput.trim().toUpperCase() === COUPON_CODE) {
      setCouponApplied(true)
      setCouponMessage(`Coupon applied: ₹${COUPON_AMOUNT} off`)
    } else {
      setCouponApplied(false)
      setCouponMessage('Invalid coupon')
    }
  }

  const payNow = (e) => {
    e.preventDefault()
    const found = validateAddress(address)
    setErrors(found)
    if (Object.keys(found).length || !items.length) return
    onCheckout({
      address,
      total,
      coupon: couponApplied ? couponInput.trim() : '',
      count: itemCount,
      items: items.map(({ book, qty }) => ({ id: book.id, qty })),
    })
  }

  const crumbBook = BOOKS.find((b) => b.id === bookId)

  return (
    <div className="store">
      <NavBar
        cartCount={cart.length}
        onHome={onHome}
        onCart={onCart}
        onOrders={onOrders}
        onLogout={onLogout}
      />

      <main className="cart-page">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <button type="button" className="book-link crumb" onClick={onHome}>
            Home
          </button>
          {crumbBook && (
            <>
              {crumbBook.tags.slice(0, 2).map((t) => (
                <span key={t}>
                  {' / '}
                  <span className="book-link">{t}</span>
                </span>
              ))}
              {' / '}
              <button type="button" className="book-link crumb" onClick={() => onOpenBook(crumbBook.id)}>
                {crumbBook.title}
              </button>
            </>
          )}
          {' / Checkout'}
        </nav>

        <h1 className="cart-heading">Shopping Cart</h1>

        {items.length === 0 ? (
          <div className="cart-empty">
            <p>Your cart is empty.</p>
            <button type="button" className="btn btn-primary cart-continue" onClick={onHome}>
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <section className="cart-panel cart-items" aria-label="Books in your cart">
              {items.map(({ book, qty }) => (
                <article key={book.id} className="cart-item">
                  <button
                    type="button"
                    className="cart-cover-btn"
                    onClick={() => onOpenBook(book.id)}
                    aria-label={`Open ${book.title}`}
                  >
                    <BookCover book={book} className="cart-cover" />
                  </button>
                  <div className="cart-item-info">
                    <h2 className="cart-item-title">{book.title}</h2>
                    <p className="book-author">
                      by <span className="book-link">{book.author}</span>
                    </p>
                    <p className="book-desc">{book.description}</p>
                    <p className="book-format">{book.format}</p>
                    <p className="book-tags">
                      {book.tags.map((t, i) => (
                        <span key={t}>
                          <span className="book-link">{t}</span>
                          {i < book.tags.length - 1 && ', '}
                        </span>
                      ))}
                    </p>
                    <p className="cart-item-price">₹{book.price}</p>
                    <p className="book-delivery">
                      Delivery by <strong>Mon, 21 Jul</strong>
                    </p>
                    <div className="qty">
                      <span className="qty-value" aria-live="polite">
                        {qty}
                      </span>
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label={`Decrease quantity of ${book.title}`}
                        disabled={qty <= 1}
                        onClick={() => onQuantity(book.id, qty - 1)}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label={`Increase quantity of ${book.title}`}
                        disabled={qty >= MAX_QTY}
                        onClick={() => onQuantity(book.id, qty + 1)}
                      >
                        +
                      </button>
                    </div>
                    <button type="button" className="cart-remove" onClick={() => onRemove(book.id)}>
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </section>

            <form className="cart-bottom" onSubmit={payNow} noValidate>
              <section className="cart-panel cart-address">
                <h2 className="cart-panel-title">Address</h2>
                <label className="cart-check">
                  <input
                    type="checkbox"
                    checked={useSaved}
                    disabled={!savedAddress}
                    onChange={(e) => toggleSaved(e.target.checked)}
                  />
                  Use Saved Address
                  {!savedAddress && <span className="cart-hint"> (none saved yet)</span>}
                </label>

                <div className="address-grid">
                  <Field id="firstName" label="First Name" placeholder="First Name" autoComplete="given-name" maxLength={50} value={address.firstName} error={errors.firstName} onChange={update('firstName')} />
                  <Field id="lastName" label="Last Name" placeholder="Last Name" autoComplete="family-name" maxLength={50} value={address.lastName} error={errors.lastName} onChange={update('lastName')} />
                  <Field id="address" label="Address" placeholder="Address Line 2" autoComplete="street-address" maxLength={150} value={address.address} error={errors.address} onChange={update('address')} />

                  <div className="span-2">
                    <Field id="email" label="e-mail" type="email" placeholder="e-mail" autoComplete="email" maxLength={100} value={address.email} error={errors.email} onChange={update('email')} />
                  </div>
                  <Field id="city" label="City" placeholder="City" autoComplete="address-level2" maxLength={60} value={address.city} error={errors.city} onChange={update('city')} />
                  <Field id="pin" label="Pin" placeholder="000000" autoComplete="postal-code" inputMode="numeric" maxLength={6} value={address.pin} error={errors.pin} onChange={update('pin')} />

                  <div className="phone-row">
                    <div className="cart-field phone-code">
                      <label htmlFor="countryCode">Phone Number</label>
                      <select
                        id="countryCode"
                        value={address.countryCode}
                        onChange={(e) => update('countryCode')(e.target.value)}
                      >
                        <option value="+91">+91</option>
                      </select>
                    </div>
                    <Field id="phone" label="&nbsp;" placeholder="1234567890" autoComplete="tel-national" inputMode="numeric" maxLength={10} value={address.phone} error={errors.phone} onChange={update('phone')} />
                  </div>
                  <Field id="state" label="State" placeholder="State" autoComplete="address-level1" maxLength={60} value={address.state} error={errors.state} onChange={update('state')} />
                  <div className="cart-field">
                    <label htmlFor="country">Country</label>
                    <select
                      id="country"
                      value={address.country}
                      onChange={(e) => update('country')(e.target.value)}
                    >
                      <option value="India">India</option>
                    </select>
                  </div>
                </div>
              </section>

              <aside className="cart-panel cart-total-panel">
                <div className="cart-promo" aria-hidden="true" />
                <div className="cart-total-body">
                  <h2 className="cart-panel-title">Grand Total</h2>
                  <div className="cart-row">
                    <span>Price ({itemCount} item{itemCount === 1 ? '' : 's'})</span>
                    <span>₹{price.toFixed(2)}</span>
                  </div>
                  <div className="cart-row">
                    <span>Tax</span>
                    <span>₹{tax.toFixed(2)}</span>
                  </div>
                  <div className="cart-row cart-row-line">
                    <span>Delivery Charges</span>
                    <span>Free</span>
                  </div>

                  <div className="coupon">
                    <input
                      type="text"
                      aria-label="Coupon code"
                      placeholder="Apply Coupon"
                      maxLength={20}
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                    />
                    <button type="button" className="btn btn-primary coupon-btn" onClick={applyCoupon}>
                      Apply
                    </button>
                  </div>
                  {couponMessage && (
                    <p className={couponApplied ? 'coupon-msg ok' : 'coupon-msg bad'} role="status">
                      {couponMessage}
                    </p>
                  )}

                  <div className="cart-row cart-row-gap">
                    <span>Discount</span>
                    <span>₹{discount}</span>
                  </div>
                  <div className="cart-row cart-total cart-row-line-top">
                    <span>Total Amount</span>
                    <span>₹{total}</span>
                  </div>

                  <button type="submit" className="btn btn-primary cart-place">
                    Pay Now
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="M3 10h18" />
                    </svg>
                  </button>
                </div>
              </aside>
            </form>
          </>
        )}
      </main>
    </div>
  )
}

export default Cart
