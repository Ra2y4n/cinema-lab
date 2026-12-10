export const genres = [
  [28, 'Action'], [12, 'Adventure'], [16, 'Animation'], [35, 'Comedy'],
  [80, 'Crime'], [99, 'Documentary'], [18, 'Drama'], [10751, 'Family'],
  [14, 'Fantasy'], [36, 'History'], [27, 'Horror'], [10402, 'Music'],
  [9648, 'Mystery'], [10749, 'Romance'], [878, 'Science Fiction'],
  [10770, 'TV Movie'], [53, 'Thriller'], [10752, 'War'], [37, 'Western'],
].map(([id, name]) => ({ id, name }));

export const filmmakers = [
  { id: 1032, name: 'Martin Scorsese', region: 'United States', summary: 'Crime, faith and the lives of outsiders.' },
  { id: 240, name: 'Stanley Kubrick', region: 'United States and United Kingdom', summary: 'Power, violence and human folly across genres.' },
  { id: 7467, name: 'David Fincher', region: 'United States', summary: 'Obsession, uncertainty and the cost of control.' },
  { id: 525, name: 'Christopher Nolan', region: 'United Kingdom', summary: 'Memory, time and the mechanics of storytelling.' },
  { id: 12160, name: 'Satyajit Ray', region: 'India', summary: 'Family life, social change and the texture of everyday Bengal.' },
  { id: 12453, name: 'Wong Kar-wai', region: 'Hong Kong', summary: 'Longing, chance encounters and time in the city.' },
  { id: 2518227, name: 'Celine Song', region: 'South Korea and Canada', summary: 'Migration, relationships and the lives people imagine for themselves.' },
];

export const collections = [
  {
    slug: 'india-on-film',
    title: 'India on film',
    description: 'Stories of friendship, work and family, told across languages and generations.',
    movieIds: [5801, 191714, 20453, 10757],
  },
  {
    slug: 'fractured-minds',
    title: 'Fractured minds',
    description: 'Psychological thrillers built around memory, obsession and unreliable points of view.',
    movieIds: [77, 807, 11324, 44214],
  },
  {
    slug: 'world-cinema',
    title: 'World cinema',
    description: 'Films from different traditions, drawn together by a distinctive sense of place.',
    movieIds: [843, 11216, 670, 496243],
  },
  {
    slug: 'after-dark',
    title: 'After dark',
    description: 'Cities at night, isolated lives and stories of crime and desire.',
    movieIds: [103, 335866, 949, 78],
  },
];
