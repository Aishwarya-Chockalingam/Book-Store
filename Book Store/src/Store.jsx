import { useState } from 'react'
import {
  BOOKS,
  CATEGORIES,
  FORMATS,
  LANGUAGES,
  PRICE_RANGES,
  SECTIONS,
  SORT_OPTIONS,
} from './books.js'
import BookCover from './BookCover.jsx'
import NavBar from './NavBar.jsx'
import './Store.css'

function BookCard({ book, onOpen }) {
  return (
    <article
      className="book-card book-card-link"
      role="link"
      tabIndex={0}
      onClick={() => onOpen(book.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen(book.id)
      }}
    >
      <BookCover book={book} />
      <div className="book-info">
        <h3 className="book-title">{book.title}</h3>
        <p className="book-author">
          by <span className="book-link">{book.author}</span>
        </p>
        <p className="book-desc">{book.description}</p>
        <p className="book-format">{book.format}</p>
        <p className="book-tags">
          {book.tags.map((tag, i) => (
            <span key={tag}>
              <span className="book-link">{tag}</span>
              {i < book.tags.length - 1 && ', '}
            </span>
          ))}
        </p>
        <p className="book-price">₹{book.price}</p>
        <p className="book-delivery">
          Delivery by <strong>Mon, 21 Jul</strong>
        </p>
      </div>
    </article>
  )
}

function Select({ label, value, options, onChange }) {
  return (
    <label className="filter">
      <span className="filter-label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  )
}

function Store({ cartCount, onOpenBook, onCart, onOrders, onLogout }) {
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [language, setLanguage] = useState('All')
  const [format, setFormat] = useState('All')
  const [priceLabel, setPriceLabel] = useState('All')
  const [sort, setSort] = useState('Relevance')

  const priceRange = PRICE_RANGES.find((r) => r.label === priceLabel)
  const query = search.trim().toLowerCase()

  let results = BOOKS.filter(
    (b) =>
      (category === 'All' || b.categories.includes(category)) &&
      (language === 'All' || b.language === language) &&
      (format === 'All' || b.format.replace(' ', '').toLowerCase() === format.toLowerCase()) &&
      priceRange.test(b.price) &&
      (!query ||
        b.title.toLowerCase().includes(query) ||
        b.author.toLowerCase().includes(query))
  )

  if (sort === 'Price: Low to High') results = [...results].sort((a, b) => a.price - b.price)
  if (sort === 'Price: High to Low') results = [...results].sort((a, b) => b.price - a.price)
  if (sort === 'Title') results = [...results].sort((a, b) => a.title.localeCompare(b.title))

  const isDefaultView =
    category === 'All' &&
    !query &&
    language === 'All' &&
    format === 'All' &&
    priceLabel === 'All' &&
    sort === 'Relevance'

  return (
    <div className="store">
      <NavBar
        cartCount={cartCount}
        onHome={() => setCategory('All')}
        onCart={onCart}
        onOrders={onOrders}
        onLogout={onLogout}
      />

      <div className="store-body">
        <nav className="store-sidebar" aria-label="Categories">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={`category${c === category ? ' active' : ''}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </nav>

        <main className="store-main">
          <div className="filters">
            <label className="filter filter-search">
              <span className="filter-label">Search you want to read here</span>
              <input
                type="search"
                placeholder="Search"
                maxLength={100}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <Select label="Language" value={language} options={LANGUAGES} onChange={setLanguage} />
            <Select label="Format (Paperback, ebook etc)" value={format} options={FORMATS} onChange={setFormat} />
            <Select
              label="Price Range"
              value={priceLabel}
              options={PRICE_RANGES.map((r) => r.label)}
              onChange={setPriceLabel}
            />
            <Select label="Sort by" value={sort} options={SORT_OPTIONS} onChange={setSort} />
          </div>

          {isDefaultView ? (
            SECTIONS.map((section) => (
              <section key={section} className="book-section">
                <h2 className="section-title">{section}</h2>
                <div className="book-grid">
                  {results
                    .filter((b) => b.section === section)
                    .map((b) => (
                      <BookCard key={b.id} book={b} onOpen={onOpenBook} />
                    ))}
                </div>
              </section>
            ))
          ) : (
            <section className="book-section">
              <h2 className="section-title">{category === 'All' ? 'Results' : category}</h2>
              {results.length ? (
                <div className="book-grid">
                  {results.map((b) => (
                    <BookCard key={b.id} book={b} onOpen={onOpenBook} />
                  ))}
                </div>
              ) : (
                <p className="no-results">No books found.</p>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  )
}

export default Store
