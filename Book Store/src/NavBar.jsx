function NavBar({ cartCount, onHome, onCart, onOrders, onLogout }) {
  return (
    <header className="store-nav">
      <div className="store-nav-left">
        <button type="button" className="store-brand" onClick={onHome}>
          Book Worm
        </button>
        <span className="store-nav-divider" />
        <button type="button" className="store-nav-link" onClick={onOrders}>
          My Orders
        </button>
        <span className="store-nav-link">My Wishlist</span>
        <span className="store-nav-link">My Writers</span>
      </div>
      <div className="store-nav-right">
        <button
          type="button"
          className="store-cart"
          onClick={onCart}
          aria-label={`Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="9" cy="20" r="1.5" />
            <circle cx="18" cy="20" r="1.5" />
            <path d="M2 3h3l2.5 12h11l2-8H6" />
          </svg>
          {cartCount > 0 && <span className="store-cart-badge">{cartCount}</span>}
        </button>
        <button type="button" className="store-logout" onClick={onLogout}>
          Logout
        </button>
      </div>
    </header>
  )
}

export default NavBar
