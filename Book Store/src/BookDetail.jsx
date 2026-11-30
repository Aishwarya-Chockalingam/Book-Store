import { useEffect, useState } from 'react'
import { api } from './api.js'
import { BOOKS, DETAILS } from './books.js'
import BookCover from './BookCover.jsx'
import NavBar from './NavBar.jsx'
import { MAX_REVIEW } from './shared.js'
import './Store.css'

function Stars({ value, label }) {
  return (
    <span className="stars" role="img" aria-label={label ?? `${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= value ? 'star on' : 'star'}>
          ★
        </span>
      ))}
    </span>
  )
}

function RelatedCard({ book, onOpen }) {
  return (
    <button type="button" className="related-card" onClick={() => onOpen(book.id)}>
      <BookCover book={book} className="related-cover" />
      <span className="related-info">
        <span className="book-title">{book.title}</span>
        <span className="book-author">
          by <span className="book-link">{book.author}</span>
        </span>
        <span className="book-desc">{book.description}</span>
        <span className="book-format">{book.format}</span>
        <span className="book-tags">
          {book.tags.map((t, i) => (
            <span key={t}>
              <span className="book-link">{t}</span>
              {i < book.tags.length - 1 && ', '}
            </span>
          ))}
        </span>
        <span className="book-price">₹{book.price}</span>
        <span className="book-delivery">
          Delivery by <strong>Mon, 21 Jul</strong>
        </span>
      </span>
    </button>
  )
}

function BookDetail({
  bookId,
  user,
  cart,
  wishlist,
  onToggleCart,
  onToggleWishlist,
  onOpenBook,
  onHome,
  onCart,
  onOrders,
  onLogout,
}) {
  const book = BOOKS.find((b) => b.id === bookId)
  const detail = DETAILS[bookId]

  // Sample reviews ship with the book; real reviews come from the database.
  const [userReviews, setUserReviews] = useState([])
  const reviews = [...userReviews, ...detail.reviews]
  const [draft, setDraft] = useState('')
  const [draftStars, setDraftStars] = useState(0)
  const [reviewError, setReviewError] = useState('')

  useEffect(() => {
    let cancelled = false
    api('GET', `/books/${bookId}/reviews`).then((res) => {
      if (!cancelled && res.ok) setUserReviews(res.data.reviews)
    })
    return () => {
      cancelled = true
    }
  }, [bookId])

  const inCart = cart.includes(bookId)
  const inWishlist = wishlist.includes(bookId)

  const related = BOOKS.filter(
    (b) => b.id !== bookId && b.categories.some((c) => book.categories.includes(c))
  )
  const relatedBooks = [
    ...related,
    ...BOOKS.filter((b) => b.id !== bookId && !related.includes(b)),
  ].slice(0, 3)

  const submitReview = async (e) => {
    e.preventDefault()
    setReviewError('')
    const text = draft.trim()
    if (!user || !text || draftStars === 0) return
    const res = await api('POST', `/books/${bookId}/reviews`, { stars: draftStars, text })
    if (!res.ok) {
      setReviewError(
        res.status === 401
          ? 'Your session has expired. Please log in again.'
          : 'We could not save your review. Please try again.',
      )
      return
    }
    // One review per user per book: a new one replaces the old one.
    setUserReviews((list) => [res.data.review, ...list.filter((r) => r.name !== user.username)])
    setDraft('')
    setDraftStars(0)
  }

  return (
    <div className="store">
      <NavBar
        cartCount={cart.length}
        onHome={onHome}
        onCart={onCart}
        onOrders={onOrders}
        onLogout={onLogout}
      />

      <div className="detail-layout">
        <div className="detail-main">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <button type="button" className="book-link crumb" onClick={onHome}>
              Home
            </button>
            {book.tags.slice(0, 2).map((t, i, arr) => (
              <span key={t}>
                {' / '}
                {i < arr.length - 1 ? <span className="book-link">{t}</span> : t}
              </span>
            ))}
          </nav>

          <section className="detail-top">
            <div className="detail-covers">
              <BookCover book={book} className="detail-cover" />
              <div className="detail-cover detail-cover-back">
                <p className="back-quote">{detail.quote}</p>
                <p className="back-blurb">{detail.blurb}</p>
                <p className="back-author">
                  About the Author
                  <br />
                  <span>{detail.authorBio.split('.')[0]}.</span>
                </p>
              </div>
            </div>

            <div className="detail-summary">
              <h1 className="detail-title">{book.title}</h1>
              <p className="book-author">
                by <span className="book-link">{book.author}</span>
              </p>
              <p className="book-desc">{book.description}</p>
              <p className="book-desc detail-publisher">
                Published by: <span className="book-link">{detail.publisher}</span>
              </p>
              <p className="book-format">{book.format}</p>
              <p className="book-tags">
                {book.tags.map((t, i) => (
                  <span key={t}>
                    <span className="book-link">{t}</span>
                    {i < book.tags.length - 1 && ', '}
                  </span>
                ))}
              </p>

              <p className="detail-price">₹{book.price}</p>
              <p className="book-delivery">
                Delivery by <strong>Mon, 21 Jul</strong>
              </p>

              <div className="detail-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onToggleCart(bookId)}
                >
                  {inCart ? 'Remove from Cart' : 'Add to Cart'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onToggleWishlist(bookId)}
                >
                  {inWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
                </button>
              </div>

              <div className="detail-facts">
                <div>
                  <span className="fact-label">Language</span>
                  <span className="book-link">{book.language}</span>
                </div>
                <div>
                  <span className="fact-label">Rating</span>
                  <Stars value={detail.rating} />
                </div>
                <div>
                  <span className="fact-label">Sells</span>
                  <strong>{detail.sold} copies sold</strong>
                </div>
              </div>
            </div>
          </section>

          <section className="detail-section">
            <h2 className="section-title">About the writer</h2>
            <div className="writer">
              <div className="writer-avatar" aria-hidden="true">
                {book.author
                  .split(' ')
                  .map((w) => w[0])
                  .join('')}
              </div>
              <div>
                <h3 className="writer-name">{book.author}</h3>
                <p className="book-desc">{detail.authorBio}</p>
              </div>
            </div>
          </section>

          <section className="detail-section">
            <h2 className="section-title">Reviews</h2>
            <div className="reviews">
              <form className="review-form" onSubmit={submitReview}>
                <div className="review-form-head">
                  <label htmlFor="review">Leave Your Review</label>
                  <span>
                    {draft.length}/{MAX_REVIEW}
                  </span>
                </div>
                <textarea
                  id="review"
                  placeholder={user ? 'Write your review' : 'Log in as a registered user to write a review'}
                  maxLength={MAX_REVIEW}
                  value={draft}
                  disabled={!user}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <div className="review-form-foot">
                  <span className="stars" role="radiogroup" aria-label="Your rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={draftStars === n}
                        aria-label={`${n} star${n > 1 ? 's' : ''}`}
                        disabled={!user}
                        className={n <= draftStars ? 'star star-btn on' : 'star star-btn'}
                        onClick={() => setDraftStars(n)}
                      >
                        ★
                      </button>
                    ))}
                  </span>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!user || !draft.trim() || draftStars === 0}
                  >
                    Submit
                  </button>
                </div>
                {reviewError && (
                  <p className="cart-field-error" role="alert">
                    {reviewError}
                  </p>
                )}
              </form>

              <div className="review-list">
                {reviews.map((r, i) => (
                  <article key={`${r.name}-${i}`} className="review">
                    <h3 className="review-name">{r.name}</h3>
                    <p>{r.text}</p>
                    <Stars value={r.stars} />
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="related" aria-label="Related reads">
          <h2 className="section-title">Related Reads</h2>
          {relatedBooks.map((b) => (
            <RelatedCard key={b.id} book={b} onOpen={onOpenBook} />
          ))}
        </aside>
      </div>
    </div>
  )
}

export default BookDetail
