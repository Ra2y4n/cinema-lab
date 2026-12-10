// A small hand-written catalog for local previews and HTTP integration tests.
const films = [
  [666277, 'Past Lives', '2023-06-02', 'ko', [18, 10749], 7.8, 'past-lives', 'Two childhood friends reconnect years after their lives take them to different countries.'],
  [191714, 'The Lunchbox', '2013-09-20', 'hi', [18, 10749], 7.3, 'the-lunchbox', 'A misdelivered lunch becomes the start of a correspondence between two strangers in Mumbai.'],
  [5801, 'Pather Panchali', '1955-08-26', 'bn', [18], 7.9, null, 'Apu and his sister Durga grow up in a rural Bengali village.'],
  [10757, 'Kabhi Khushi Kabhie Gham', '2001-12-14', 'hi', [18, 10749], 7.7, null, 'A younger brother tries to reunite his fractured family.'],
  [77, 'Memento', '2000-10-11', 'en', [9648, 53], 8.2, 'memento', 'A man with short-term memory loss pieces together clues through notes and photographs.'],
  [807, 'Se7en', '1995-09-22', 'en', [80, 9648, 53], 8.4, 'se7en', 'Two detectives investigate a series of murders framed around the seven deadly sins.'],
  [11324, 'Shutter Island', '2010-02-19', 'en', [18, 9648, 53], 8.2, null, 'A marshal investigates a disappearance at an isolated psychiatric hospital.'],
  [843, 'In the Mood for Love', '2000-09-29', 'cn', [18, 10749], 8.1, null, 'Two neighbours in 1960s Hong Kong form a quiet bond.'],
  [11216, 'Cinema Paradiso', '1988-11-17', 'it', [18, 10749], 8.4, null, 'A filmmaker remembers the village cinema that shaped his childhood.'],
  [670, 'Oldboy', '2003-11-21', 'ko', [18, 53, 9648], 8.3, 'oldboy', 'A man abruptly freed after years of captivity searches for the person who imprisoned him.'],
  [103, 'Taxi Driver', '1976-02-09', 'en', [80, 18], 8.1, null, 'A former soldier drives through New York at night as his isolation deepens.'],
  [949, 'Heat', '1995-12-15', 'en', [80, 18, 28], 7.9, null, 'A detective and a professional thief pursue each other across Los Angeles.'],
  [414906, 'The Batman', '2022-03-01', 'en', [80, 9648, 53], 7.7, 'the-batman', 'Batman follows a chain of clues left by a killer in Gotham City.'],
  [335866, 'Circle', '2015-05-28', 'en', [18, 27, 878, 53], 6.0, null, 'Strangers wake up in a chamber and face a series of collective decisions.'],
  [78, 'Blade Runner', '1982-06-25', 'en', [878, 18, 53], 7.9, null, 'A former blade runner is sent to find fugitives in a futuristic Los Angeles.'],
  [62, '2001: A Space Odyssey', '1968-04-02', 'en', [12, 878, 9648], 8.1, null, 'A mysterious object prompts a mission beyond Earth.'],
  [999000001, 'The Sunday Screening', new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10), 'en', [18], 0, null, 'A fictional upcoming film for the sample catalog.'],
];

export const demoMovies = films.map(([id, title, release_date, original_language, genre_ids, vote_average, poster, overview], index) => ({
  id, title, release_date, original_language, genre_ids, vote_average, overview,
  popularity: films.length - index,
  vote_count: vote_average ? 250 : 0,
  poster_path: poster ? `/images/programme/${poster}.jpg` : null,
  backdrop_path: null
}));

export const demoMovieDetails = new Map([
  [666277, { runtime: 106, director: [2518227, 'Celine Song'], cast: [[547178, 'Greta Lee', 'Nora'], [133302, 'Teo Yoo', 'Hae Sung'], [1035617, 'John Magaro', 'Arthur']] }],
  [191714, { runtime: 104, director: [1175040, 'Ritesh Batra'], cast: [[76793, 'Irrfan Khan', 'Saajan'], [1281696, 'Nimrat Kaur', 'Ila']] }],
  [5801, { runtime: 125, director: [12160, 'Satyajit Ray'], cast: [[1147940, 'Subir Banerjee', 'Apu']] }],
  [843, { runtime: 98, director: [12453, 'Wong Kar-wai'], cast: [[1337, 'Tony Leung Chiu-wai', 'Chow Mo-wan'], [5168, 'Maggie Cheung', 'Su Li-zhen']] }],
  [77, { runtime: 113, director: [525, 'Christopher Nolan'], cast: [[529, 'Guy Pearce', 'Leonard'], [530, 'Carrie-Anne Moss', 'Natalie']] }],
  [807, { runtime: 127, director: [7467, 'David Fincher'], cast: [[287, 'Brad Pitt', 'Mills'], [192, 'Morgan Freeman', 'Somerset']] }],
  [11324, { runtime: 138, director: [1032, 'Martin Scorsese'], cast: [[6193, 'Leonardo DiCaprio', 'Teddy Daniels']] }],
  [103, { runtime: 114, director: [1032, 'Martin Scorsese'], cast: [[380, 'Robert De Niro', 'Travis Bickle']] }],
  [414906, { runtime: 176, director: [51890, 'Matt Reeves'], cast: [[11288, 'Robert Pattinson', 'Bruce Wayne'], [996701, 'Zoë Kravitz', 'Selina Kyle']], trailer: 'mqqft2x_Aa4' }],
  [62, { runtime: 149, director: [240, 'Stanley Kubrick'], cast: [[2433, 'Keir Dullea', 'Dave Bowman']] }],
]);
