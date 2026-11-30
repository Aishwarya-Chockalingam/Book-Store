import { useEffect, useState } from 'react'
import { api } from './api.js'
import bookImg from './assets/book.svg'
import BookDetail from './BookDetail.jsx'
import Cart from './Cart.jsx'
import Login from './Login.jsx'
import Orders from './Orders.jsx'
import Payment from './Payment.jsx'
import Store from './Store.jsx'
import './App.css'

function App() {
  const [page, setPage] = useState('home')
  const [user, setUser] = useState(null)
  const [bookId, setBookId] = useState(null)
  const [cart, setCart] = useState([])
  const [wishlist, setWishlist] = useState([])
  const [quantities, setQuantities] = useState({})
  const [savedAddress, setSavedAddress] = useState(null)
  const [checkout, setCheckout] = useState(null)

  // Restore the session (HttpOnly cookie) after a page refresh.
  useEffect(() => {
    let cancelled = false
    api('GET', '/me').then((res) => {
      if (cancelled || !res.ok || !res.data?.user) return
      setUser(res.data.user)
      setSavedAddress(res.data.address)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const toggle = (setter) => (id) =>
    setter((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))

  const setQuantity = (id, qty) => setQuantities((q) => ({ ...q, [id]: qty }))

  const removeFromCart = (id) => {
    setCart((list) => list.filter((x) => x !== id))
    setQuantities(({ [id]: _removed, ...rest }) => rest)
  }

  const placeOrder = (address) => {
    setSavedAddress(address)
    setCart([])
    setQuantities({})
  }

  const authenticated = (data) => {
    setUser(data.user)
    setSavedAddress(data.address ?? null)
    setPage('store')
  }

  const logout = () => {
    api('POST', '/logout')
    setUser(null)
    setCart([])
    setWishlist([])
    setQuantities({})
    setSavedAddress(null)
    setCheckout(null)
    setBookId(null)
    setPage('home')
  }

  const openBook = (id) => {
    setBookId(id)
    setPage('book')
    window.scrollTo(0, 0)
  }

  const nav = {
    onHome: () => setPage('store'),
    onCart: () => setPage('cart'),
    onOrders: () => setPage('orders'),
    onLogout: logout,
  }

  if (page === 'orders') {
    return <Orders user={user} cartCount={cart.length} onLogin={() => setPage('login')} {...nav} />
  }

  if (page === 'payment' && checkout) {
    return (
      <Payment
        checkout={checkout}
        user={user}
        cartCount={cart.length}
        onComplete={placeOrder}
        {...nav}
      />
    )
  }

  if (page === 'cart') {
    return (
      <Cart
        cart={cart}
        quantities={quantities}
        savedAddress={savedAddress}
        bookId={bookId}
        onQuantity={setQuantity}
        onRemove={removeFromCart}
        onCheckout={(details) => {
          setCheckout(details)
          setPage('payment')
        }}
        onOpenBook={openBook}
        {...nav}
      />
    )
  }

  if (page === 'book') {
    return (
      <BookDetail
        key={bookId}
        bookId={bookId}
        user={user}
        cart={cart}
        wishlist={wishlist}
        onToggleCart={toggle(setCart)}
        onToggleWishlist={toggle(setWishlist)}
        onOpenBook={openBook}
        {...nav}
      />
    )
  }

  if (page === 'store') {
    return <Store cartCount={cart.length} onOpenBook={openBook} {...nav} />
  }

  if (page === 'login') {
    return <Login onBack={() => setPage('home')} onSuccess={authenticated} />
  }

  return (
    <main className="welcome">
      <h1 className="welcome-title">Welcome to Bookstore</h1>
      <div className="welcome-buttons">
        <button
          type="button"
          className="welcome-button"
          onClick={() => setPage(user ? 'store' : 'login')}
        >
          Registered User
        </button>
        <button
          type="button"
          className="welcome-button"
          onClick={() => setPage('store')}
        >
          Guest User
        </button>
      </div>
      <img src={bookImg} className="welcome-book" width="64" height="64" alt="Open book" />
    </main>
  )
}

export default App
