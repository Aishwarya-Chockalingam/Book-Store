import { useEffect, useState } from 'react'
import { api } from './api.js'
import { BOOKS } from './books.js'
import NavBar from './NavBar.jsx'
import './Store.css'

// SQLite stores UTC as "YYYY-MM-DD HH:MM:SS".
const formatDate = (value) => {
  const d = new Date(`${value.replace(' ', 'T')}Z`)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function Orders({ user, cartCount, onHome, onCart, onOrders, onLogin, onLogout }) {
  const [state, setState] = useState({ status: user ? 'loading' : 'guest', orders: [] })

  useEffect(() => {
    if (!user) return undefined
    let cancelled = false
    api('GET', '/orders').then((res) => {
      if (cancelled) return
      setState(
        res.ok
          ? { status: 'ready', orders: res.data.orders }
          : { status: 'error', orders: [] },
      )
    })
    return () => {
      cancelled = true
    }
  }, [user])

  return (
    <div className="store">
      <NavBar
        cartCount={cartCount}
        onHome={onHome}
        onCart={onCart}
        onOrders={onOrders}
        onLogout={onLogout}
      />

      <main className="cart-page">
        <h1 className="cart-heading">My Orders</h1>

        {state.status === 'guest' && (
          <div className="cart-empty">
            <p>Log in as a registered user to see your orders.</p>
            <button type="button" className="btn btn-primary cart-continue" onClick={onLogin}>
              Log in
            </button>
          </div>
        )}

        {state.status === 'loading' && <p className="no-results">Loading your orders...</p>}

        {state.status === 'error' && (
          <p className="no-results" role="alert">
            We could not load your orders. Please try again.
          </p>
        )}

        {state.status === 'ready' && state.orders.length === 0 && (
          <div className="cart-empty">
            <p>You have not placed any orders yet.</p>
            <button type="button" className="btn btn-primary cart-continue" onClick={onHome}>
              Start shopping
            </button>
          </div>
        )}

        {state.status === 'ready' &&
          state.orders.map((order) => (
            <section key={order.id} className="cart-panel order-card" aria-label={`Order ${order.id}`}>
              <header className="order-head">
                <h2 className="cart-panel-title">Order #{order.id}</h2>
                <span className="order-date">{formatDate(order.createdAt)}</span>
              </header>

              <ul className="order-items">
                {order.items.map((item) => {
                  const book = BOOKS.find((b) => b.id === item.id)
                  return (
                    <li key={item.id}>
                      <span>
                        {book ? book.title : `Book #${item.id}`}
                        {item.qty > 1 && ` × ${item.qty}`}
                      </span>
                      <span>₹{item.price * item.qty}</span>
                    </li>
                  )
                })}
              </ul>

              <div className="cart-row">
                <span>Tax</span>
                <span>₹{order.tax}</span>
              </div>
              {order.discount > 0 && (
                <div className="cart-row">
                  <span>Discount</span>
                  <span>-₹{order.discount}</span>
                </div>
              )}
              <div className="cart-row cart-total cart-row-line-top">
                <span>Total</span>
                <span>₹{order.total}</span>
              </div>
              {order.address && (
                <p className="order-address">
                  Delivering to {order.address.firstName} {order.address.lastName},{' '}
                  {order.address.city}
                </p>
              )}
            </section>
          ))}
      </main>
    </div>
  )
}

export default Orders
