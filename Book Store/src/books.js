export const CATEGORIES = [
  'All',
  'Romance',
  'Mystery',
  'Science Fiction',
  'Fantasy',
  'Historical',
  'Biography',
  'Self-help',
  'Memoir',
  'Travel',
  'Cooking',
  "Children's",
  'Young Adult',
  'Comics & Graphic Novels',
  'Poetry',
  'Drama',
  'Science',
  'Philosophy',
  'Religion',
  'Language Learning',
]

export const SECTIONS = ['Recommended for You', 'Bestsellers this Month', 'New Launches']

// `categories` maps each book to sidebar categories; `tags` are the genre labels shown on the card.
export const BOOKS = [
  {
    id: 1,
    section: 'Recommended for You',
    title: 'The Art of Focus',
    author: 'Arjun Patel',
    description: 'Practical guide to mastering focus & boosting productivity every day.',
    format: 'Paperback',
    language: 'English',
    tags: ['Non-fiction', 'Self Help'],
    categories: ['Self-help'],
    price: 399,
    cover: { bg: '#f1ede4', color: '#1d1d1d', label: 'THE ART OF FOCUS' },
  },
  {
    id: 2,
    section: 'Recommended for You',
    title: 'The Art of Learning',
    author: 'Raj Patel',
    description: 'Master the mindset and methods for effective lifelong learning.',
    format: 'Paperback',
    language: 'English',
    tags: ['Non-fiction', 'Self Help'],
    categories: ['Self-help', 'Language Learning'],
    price: 259,
    cover: { bg: '#c8402a', color: '#ffffff', label: 'THE ART OF LEARNING' },
  },
  {
    id: 3,
    section: 'Recommended for You',
    title: 'The Path to Success',
    author: 'James Wright',
    description: 'A practical guide to achieving goals with clarity and confidence.',
    format: 'Paperback',
    language: 'English',
    tags: ['Non-fiction', 'Self Help'],
    categories: ['Self-help'],
    price: 359,
    cover: { bg: '#2a6f8a', color: '#f4c542', label: 'THE PATH TO SUCCESS' },
  },
  {
    id: 4,
    section: 'Bestsellers this Month',
    title: 'The Midnight Hour',
    author: 'James Adams',
    description: "Haunting tale of a man's journey & the shadows of a forgotten past.",
    format: 'Paperback',
    language: 'English',
    tags: ['Fiction', 'Thriller', 'Horror'],
    categories: ['Mystery', 'Drama'],
    price: 299,
    cover: { bg: '#1c3a3a', color: '#e8e8e8', label: 'THE MIDNIGHT HOUR' },
  },
  {
    id: 5,
    section: 'Bestsellers this Month',
    title: 'Beneath the Stars',
    author: 'Jessica Martin',
    description: 'A heartwarming tale, where two souls discover who you need.',
    format: 'Hard Cover',
    language: 'English',
    tags: ['Fiction', 'Love', 'Drama'],
    categories: ['Romance', 'Drama'],
    price: 499,
    cover: { bg: '#3b2a5a', color: '#f0d9b5', label: 'BENEATH THE STARS' },
  },
  {
    id: 6,
    section: 'Bestsellers this Month',
    title: 'The Final Frontier',
    author: 'Laura Mitchell',
    description: 'A mission to space secrets to change humanity forever.',
    format: 'Paperback',
    language: 'English',
    tags: ['Fiction', 'Thriller'],
    categories: ['Science Fiction', 'Science'],
    price: 359,
    cover: { bg: '#1f3f66', color: '#ffffff', label: 'THE FINAL FRONTIER' },
  },
  {
    id: 7,
    section: 'New Launches',
    title: 'Joy of Minimalism',
    author: 'Daniel Reed',
    description: 'Declutter your life to uncover peace, clarity, and joy.',
    format: 'Paperback',
    language: 'English',
    tags: ['Non-fiction', 'Self Help'],
    categories: ['Self-help', 'Philosophy'],
    price: 149,
    cover: { bg: '#f5d03b', color: '#1d1d1d', label: 'THE JOY OF MINIMALISM' },
  },
  {
    id: 8,
    section: 'New Launches',
    title: 'The Vanishing House',
    author: 'Clara Nelson',
    description: 'A chilling mystery unfolds within a house that disappears.',
    format: 'eBook',
    language: 'English',
    tags: ['Fiction', 'Horror'],
    categories: ['Mystery'],
    price: 99,
    cover: { bg: '#1d3b45', color: '#e9e4d0', label: 'THE VANISHING HOUSE' },
  },
  {
    id: 9,
    section: 'New Launches',
    title: 'The Lost Kitten',
    author: 'Emilly Parker',
    description: 'A heartwarming tale of courage, friendship, and feline adventure.',
    format: 'Hardcover',
    language: 'English',
    tags: ['Fiction', 'Children'],
    categories: ["Children's"],
    price: 339,
    cover: { bg: '#ee8a2b', color: '#fff6c8', label: 'THE LOST KITTEN' },
  },
]

export const LANGUAGES = ['All', 'English']
export const FORMATS = ['All', 'Paperback', 'Hardcover', 'eBook']
export const PRICE_RANGES = [
  { label: 'All', test: () => true },
  { label: 'Under ₹200', test: (p) => p < 200 },
  { label: '₹200 - ₹400', test: (p) => p >= 200 && p <= 400 },
  { label: 'Over ₹400', test: (p) => p > 400 },
]
export const SORT_OPTIONS = ['Relevance', 'Price: Low to High', 'Price: High to Low', 'Title']

// Extra info shown on the book detail page, keyed by book id.
export const DETAILS = {
  1: {
    publisher: 'ABC Publishers',
    quote: '"A sharp, practical roadmap to deep work."',
    blurb:
      'In The Art of Focus, Arjun Patel shows how to prioritize what matters, silence distractions, and build routines that protect your attention.',
    authorBio:
      'Arjun Patel is a productivity researcher and speaker. He has coached teams across India on deep work and sustainable habits, and writes about focus, attention and everyday performance.',
    rating: 4,
    sold: 212,
    reviews: [{ name: 'Meera K.', stars: 4, text: 'Clear, practical and easy to apply. The chapter on single-tasking changed my mornings.' }],
  },
  2: {
    publisher: 'Lighthouse Press',
    quote: '"Learning how to learn is the ultimate skill."',
    blurb:
      'Raj Patel breaks down the mindset and methods behind effective lifelong learning, from spaced practice to curiosity-driven study.',
    authorBio:
      'Raj Patel is an educator and learning coach. His workshops help students and professionals build study systems that last, and he writes about memory, mastery and motivation.',
    rating: 5,
    sold: 318,
    reviews: [{ name: 'Sanjay R.', stars: 5, text: 'Finally a book on learning that is full of real techniques instead of theory.' }],
  },
  3: {
    publisher: 'Summit Books',
    quote: '"Goals become achievable when the path is clear."',
    blurb:
      'James Wright offers a practical guide to setting goals with clarity and pursuing them with confidence, one deliberate step at a time.',
    authorBio:
      'James Wright is a business mentor and former startup founder. He has spent two decades advising young professionals on career growth and personal strategy.',
    rating: 4,
    sold: 187,
    reviews: [{ name: 'Priya S.', stars: 4, text: 'Motivating without being preachy. The goal-setting worksheets are genuinely useful.' }],
  },
  4: {
    publisher: 'Nightfall Publishing',
    quote: '"A haunting, unputdownable thriller."',
    blurb:
      'A man returns to the town he fled decades ago, only to find that the shadows of his forgotten past are waiting for him.',
    authorBio:
      "James Adams writes atmospheric thrillers and horror. His debut novels have been shortlisted for several regional fiction awards, and he lives in Edinburgh.",
    rating: 4,
    sold: 540,
    reviews: [{ name: 'Rohan D.', stars: 5, text: 'Read it in one sitting. The ending gave me chills.' }],
  },
  5: {
    publisher: 'Rosewater Books',
    quote: '"Tender, romantic and beautifully told."',
    blurb:
      'Two strangers meet under a vast night sky and discover that some connections are written in the stars.',
    authorBio:
      'Jessica Martin is a romance novelist whose stories have charmed readers in over a dozen countries. She writes from a small seaside town.',
    rating: 5,
    sold: 689,
    reviews: [{ name: 'Anita V.', stars: 5, text: 'Swoon-worthy and heartfelt. I cried happy tears at the end.' }],
  },
  6: {
    publisher: 'Orbit Lane',
    quote: '"A thrilling ride to the edge of space."',
    blurb:
      'A crew launches on a mission to uncover secrets hidden beyond the solar system, secrets that could change humanity forever.',
    authorBio:
      'Laura Mitchell is a former aerospace engineer turned science-fiction author. She blends real science with fast-paced storytelling.',
    rating: 4,
    sold: 402,
    reviews: [{ name: 'Karan M.', stars: 4, text: 'Great pacing and surprisingly believable science. Loved the crew dynamics.' }],
  },
  7: {
    publisher: 'ABC Publishers',
    quote: '"A refreshing path to clarity in a cluttered world."',
    blurb:
      'Discover how less can truly be more. In The Joy of Minimalism, Daniel Reed guides you through practical strategies to declutter your mind, space, and schedule. Whether you\'re overwhelmed, overcommitted, or just over it, this book offers a calm, mindful approach to building a simpler, more fulfilling life.',
    authorBio:
      'Daniel Reed is a writer, minimalist, and productivity coach based in San Francisco. With a passion for intentional living, Daniel has dedicated his career to helping individuals simplify their lives: one habit, one space, and one thought at a time. He is the author of The Joy of Minimalism, an acclaimed guide to decluttering both physically and mentally. His other works include Less, But Better and The Focus Reset, which have helped thousands rethink consumerism, prioritize what truly matters, and build sustainable systems for personal growth.',
    rating: 5,
    sold: 145,
    reviews: [
      {
        name: 'John Smith',
        stars: 5,
        text: 'The accordion component delivers large amounts of content in a small space through progressive disclosure. The user gets key details about the underlying content and can choose to expand that content within the constraints of the accordion.',
      },
    ],
  },
  8: {
    publisher: 'Nightfall Publishing',
    quote: '"Creepy, clever and impossible to put down."',
    blurb:
      'When a house vanishes overnight, a lone investigator must unravel a chilling mystery that blurs the line between the real and the unseen.',
    authorBio:
      'Clara Nelson writes gothic mysteries and horror. Her short stories have appeared in numerous anthologies, and this is her first full-length novel.',
    rating: 4,
    sold: 96,
    reviews: [{ name: 'Dev P.', stars: 4, text: 'Spooky and atmospheric, with a twist I did not see coming.' }],
  },
  9: {
    publisher: 'Little Acorn',
    quote: '"A heartwarming adventure for all ages."',
    blurb:
      'A small kitten sets out on a big adventure, finding courage, friendship and a way home along the way.',
    authorBio:
      "Emilly Parker is a children's author and illustrator. Her warm, funny stories about animals have been read in classrooms and bedrooms around the world.",
    rating: 5,
    sold: 271,
    reviews: [{ name: 'Nisha T.', stars: 5, text: 'My daughter asks for this every night. The pictures are lovely too.' }],
  },
}

