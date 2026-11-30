import { useState } from 'react'
import { api } from './api.js'
import { BOOKS } from './books.js'
import BookCover from './BookCover.jsx'
import NavBar from './NavBar.jsx'
import './Store.css'

const METHODS = ['Credit Card', 'Debit card', 'UPI', 'Wallet']
const WALLETS = ['Paytm', 'PhonePe', 'Amazon Pay']
const EMPTY = { number: '', name: '', cvv: '', expiry: '', upi: '', wallet: WALLETS[0] }

const isCard = (method) => method === 'Credit Card' || method === 'Debit card'

function formatNumber(value) {
  const digits = value.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(\d{4})(?=\d)/g, '$1-')
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 6)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

function validate(method, f) {
  const errors = {}
  if (isCard(method)) {
    const digits = f.number.replace(/\D/g, '')
    if (digits.length !== 16) errors.number = 'Enter a 16-digit card number'
    if (!f.name.trim()) errors.name = 'Enter the name on the card'
    if (!/^\d{3,4}$/.test(f.cvv)) errors.cvv = 'Enter a valid CVV'
    const m = /^(0[1-9]|1[0-2])\/(\d{4})$/.exec(f.expiry)
    const now = new Date()
    const expired = m && (Number(m[2]) < now.getFullYear() || (Number(m[2]) === now.getFullYear() && Number(m[1]) < now.getMonth() + 1))
    if (!m || expired) errors.expiry = 'Enter a valid expiry (MM/YYYY)'
  } else if (method === 'UPI') {
    if (!/^[\w.-]{2,64}@[a-zA-Z]{2,32}$/.test(f.upi.trim())) errors.upi = 'Enter a valid UPI ID'
  } else if (!WALLETS.includes(f.wallet)) {
    errors.wallet = 'Choose a wallet'
  }
  return errors
}

function Input({ id, label, value, error, onChange, ...rest }) {
  return (
    <div className="pay-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        aria-invalid={Boolean(error)}
        onChange={(e) => onChange(e.target.value)}
        {...rest}
      />
      {error && (
        <span className="cart-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

function Payment({ checkout, user, cartCount, onComplete, onHome, onCart, onOrders, onLogout }) {
  const [method, setMethod] = useState(METHODS[0])
  const [fields, setFields] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [paid, setPaid] = useState(false)
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const set = (key) => (value) => setFields((f) => ({ ...f, [key]: value }))

  const chooseMethod = (m) => {
    setMethod(m)
    setFields(EMPTY)
    setErrors({})
  }

  const submit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    const found = validate(method, fields)
    setErrors(found)
    if (Object.keys(found).length || submitting) return
    // Demo only: payment details are never sent anywhere. Wipe them immediately.
    setFields(EMPTY)

    if (user) {
      // Registered users: the server prices and stores the order (only the book ids,
      // quantities, coupon and address are sent, never payment details).
      setSubmitting(true)
      const res = await api('POST', '/orders', {
        items: checkout.items,
        address: checkout.address,
        coupon: checkout.coupon,
      })
      setSubmitting(false)
      if (!res.ok) {
        setSubmitError(
          res.status === 401
            ? 'Your session has expired. Please log in again.'
            : 'We could not place your order. Please try again.',
        )
        return
      }
      setSaved(true)
    }
    setPaid(true)
    onComplete(checkout.address)
  }

  return (
    <div className="store">
      <NavBar
        cartCount={cartCount}
        onHome={onHome}
        onCart={onCart}
        onOrders={onOrders}
        onLogout={onLogout}
      />

      <main className="pay-page">
        {paid ? (
          <section className="pay-modal pay-success" role="status" aria-labelledby="pay-success-title">
            <span className="pay-check" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#161616" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <h1 id="pay-success-title" className="pay-success-title">
              Your purchase of the
              <br />
              following reads is successful
            </h1>

            <div className="pay-purchased">
              {checkout.items.map(({ id, qty }) => {
                const book = BOOKS.find((b) => b.id === id)
                if (!book) return null
                return (
                  <article key={id} className="pay-book">
                    <BookCover book={book} className="pay-book-cover" />
                    <div className="pay-book-info">
                      <h2>{book.title}</h2>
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
                      <p className="pay-book-price">
                        ₹{book.price}
                        {qty > 1 && <span className="pay-book-qty"> × {qty}</span>}
                      </p>
                      <p className="book-delivery">
                        Delivery by <strong>Mon, 21 Jul</strong>
                      </p>
                    </div>
                  </article>
                )
              })}
            </div>

            <button type="button" className="btn btn-primary pay-continue" onClick={onHome}>
              Continue your Shopping
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="1.5" />
                <path d="M12 4v16M3 9h18" />
              </svg>
            </button>
            <p className="pay-saved-note">
              {saved ? (
                <>
                  Your order has been saved.{' '}
                  <button type="button" className="cart-remove pay-orders-link" onClick={onOrders}>
                    View My Orders
                  </button>
                </>
              ) : (
                'You checked out as a guest, so this order is not saved. Log in as a registered user to keep your order history.'
              )}
            </p>
          </section>
        ) : (
          <section className="pay-modal" aria-labelledby="pay-title">
            <header className="pay-head">
              <h1 id="pay-title">Complete Payment</h1>
              <p>Payable Amount: ₹{checkout.total}</p>
            </header>

            <div className="pay-body">
              <div className="pay-tabs" role="tablist" aria-label="Payment method">
                {METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={m === method}
                    className={`pay-tab${m === method ? ' active' : ''}`}
                    onClick={() => chooseMethod(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <form className="pay-form" role="tabpanel" onSubmit={submit} noValidate autoComplete="off">
                {isCard(method) && (
                  <div className="pay-grid">
                    <Input id="cc-number" label="Card Number" placeholder="XXXX-XXXX-XXXX-XXXX" inputMode="numeric" autoComplete="cc-number" maxLength={19} value={fields.number} error={errors.number} onChange={(v) => set('number')(formatNumber(v))} />
                    <Input id="cc-name" label="Name on Card" placeholder="Name" autoComplete="cc-name" maxLength={60} value={fields.name} error={errors.name} onChange={set('name')} />
                    <Input id="cc-cvv" label="CVV" type="password" placeholder="XXX" inputMode="numeric" autoComplete="cc-csc" maxLength={4} value={fields.cvv} error={errors.cvv} onChange={(v) => set('cvv')(v.replace(/\D/g, ''))} />
                    <Input id="cc-exp" label="Date of Expiry" placeholder="MM/YYYY" inputMode="numeric" autoComplete="cc-exp" maxLength={7} value={fields.expiry} error={errors.expiry} onChange={(v) => set('expiry')(formatExpiry(v))} />
                  </div>
                )}

                {method === 'UPI' && (
                  <div className="pay-grid">
                    <Input id="upi" label="UPI ID" placeholder="name@bank" maxLength={80} value={fields.upi} error={errors.upi} onChange={set('upi')} />
                  </div>
                )}

                {method === 'Wallet' && (
                  <div className="pay-grid">
                    <div className="pay-field">
                      <label htmlFor="wallet">Wallet</label>
                      <select id="wallet" value={fields.wallet} onChange={(e) => set('wallet')(e.target.value)}>
                        {WALLETS.map((w) => (
                          <option key={w} value={w}>
                            {w}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <p className="pay-note">
                  Demo checkout: no payment is processed and payment details are never stored.
                </p>
                {submitError && (
                  <p className="cart-field-error" role="alert">
                    {submitError}
                  </p>
                )}

                <button type="submit" className="btn btn-primary pay-submit" disabled={submitting}>
                  Pay Now
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M3 10h18" />
                  </svg>
                </button>
              </form>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default Payment
