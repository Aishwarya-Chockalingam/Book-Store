function BookCover({ book, className = '' }) {
  return (
    <div
      className={`book-cover ${className}`}
      style={{ background: book.cover.bg, color: book.cover.color }}
      aria-hidden="true"
    >
      <span className="book-cover-title">{book.cover.label}</span>
      <span className="book-cover-author">{book.author.toUpperCase()}</span>
    </div>
  )
}

export default BookCover
