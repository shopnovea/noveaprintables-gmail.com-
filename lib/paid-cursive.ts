/** Paid cursive worksheets for the NOVÉA Activity Center. Printable PDFs require paid Stripe session verification. */
export const paidCursiveSheets = [
  {
    "id": "activity_cursive_writing_01",
    "name": "Cursive: Everyday Words",
    "age": "Ages 6–8",
    "level": "Beginner",
    "words": [
      "hello",
      "smile",
      "friend",
      "happy"
    ]
  },
  {
    "id": "activity_cursive_writing_02",
    "name": "Cursive: Home & Family",
    "age": "Ages 6–8",
    "level": "Beginner",
    "words": [
      "home",
      "family",
      "love",
      "kind"
    ]
  },
  {
    "id": "activity_cursive_writing_03",
    "name": "Cursive: Nature Words",
    "age": "Ages 6–8",
    "level": "Beginner",
    "words": [
      "sun",
      "leaf",
      "rain",
      "flower"
    ]
  },
  {
    "id": "activity_cursive_writing_04",
    "name": "Cursive: Animal Friends",
    "age": "Ages 6–8",
    "level": "Beginner",
    "words": [
      "cat",
      "dog",
      "rabbit",
      "puppy"
    ]
  },
  {
    "id": "activity_cursive_writing_05",
    "name": "Cursive: School Day",
    "age": "Ages 6–8",
    "level": "Beginner",
    "words": [
      "book",
      "pencil",
      "learn",
      "teacher"
    ]
  },
  {
    "id": "activity_cursive_writing_06",
    "name": "Cursive: Four Seasons",
    "age": "Ages 6–8",
    "level": "Beginner",
    "words": [
      "spring",
      "summer",
      "autumn",
      "winter"
    ]
  },
  {
    "id": "activity_cursive_writing_07",
    "name": "Cursive: Positive Words",
    "age": "Ages 9–11",
    "level": "Growing Skills",
    "words": [
      "brave",
      "gentle",
      "patient",
      "creative"
    ]
  },
  {
    "id": "activity_cursive_writing_08",
    "name": "Cursive: Space & Stars",
    "age": "Ages 9–11",
    "level": "Growing Skills",
    "words": [
      "planet",
      "comet",
      "galaxy",
      "starlight"
    ]
  },
  {
    "id": "activity_cursive_writing_09",
    "name": "Cursive: Garden Words",
    "age": "Ages 9–11",
    "level": "Growing Skills",
    "words": [
      "butterfly",
      "sunflower",
      "rainbow",
      "blossom"
    ]
  },
  {
    "id": "activity_cursive_writing_10",
    "name": "Cursive: Ocean Words",
    "age": "Ages 9–11",
    "level": "Growing Skills",
    "words": [
      "seahorse",
      "dolphin",
      "coral reef",
      "ocean waves"
    ]
  },
  {
    "id": "activity_cursive_writing_11",
    "name": "Cursive: Friendship Phrases",
    "age": "Ages 9–11",
    "level": "Growing Skills",
    "words": [
      "best friends",
      "share a smile",
      "kind words",
      "helping hands"
    ]
  },
  {
    "id": "activity_cursive_writing_12",
    "name": "Cursive: Writing Confidence",
    "age": "Ages 9–11",
    "level": "Growing Skills",
    "words": [
      "keep trying",
      "practice daily",
      "great progress",
      "believe in you"
    ]
  },
  {
    "id": "activity_cursive_writing_13",
    "name": "Cursive: Inspiring Phrases",
    "age": "Ages 12+",
    "level": "Advanced",
    "words": [
      "every step counts",
      "choose kindness",
      "a fresh beginning",
      "create with courage"
    ]
  },
  {
    "id": "activity_cursive_writing_14",
    "name": "Cursive: Mindful Moments",
    "age": "Ages 12+",
    "level": "Advanced",
    "words": [
      "take your time",
      "enjoy the little things",
      "breathe in and out",
      "find the bright side"
    ]
  },
  {
    "id": "activity_cursive_writing_15",
    "name": "Cursive: Nature Sentences",
    "age": "Ages 12+",
    "level": "Advanced",
    "words": [
      "the flowers are blooming",
      "a breeze moves the leaves",
      "sunlight warms the garden",
      "birds sing in the morning"
    ]
  },
  {
    "id": "activity_cursive_writing_16",
    "name": "Cursive: Gratitude Practice",
    "age": "Ages 12+",
    "level": "Advanced",
    "words": [
      "thank you for today",
      "i value our friendship",
      "small things bring joy",
      "kindness makes a difference"
    ]
  },
  {
    "id": "activity_cursive_writing_17",
    "name": "Cursive: Christmas Wishes",
    "age": "Ages 9–11",
    "level": "Seasonal",
    "words": [
      "merry christmas",
      "warm winter wishes",
      "holiday kindness",
      "joy to the world"
    ]
  },
  {
    "id": "activity_cursive_writing_18",
    "name": "Cursive: Winter Wonderland",
    "age": "Ages 9–11",
    "level": "Seasonal",
    "words": [
      "snowflakes dance",
      "cozy winter morning",
      "frosty windows",
      "a peaceful snowfall"
    ]
  },
  {
    "id": "activity_cursive_writing_19",
    "name": "Cursive: Autumn & Thanksgiving",
    "age": "Ages 12+",
    "level": "Seasonal",
    "words": [
      "gather together",
      "crisp autumn leaves",
      "grateful hearts",
      "a harvest of thanks"
    ]
  },
  {
    "id": "activity_cursive_writing_20",
    "name": "Cursive: New Year & Spring",
    "age": "Ages 12+",
    "level": "Seasonal",
    "words": [
      "a new year begins",
      "fresh ideas grow",
      "welcome springtime",
      "bright new beginnings"
    ]
  }
] as const;
export const paidCursiveIds = paidCursiveSheets.map(sheet => sheet.id);
