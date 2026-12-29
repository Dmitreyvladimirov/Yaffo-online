// Shop signs as they are: languages, colours, and places the municipal register does not name. Arabic is never translated or guessed.
// Sources: 'photo' = read on a street panorama of 2023 (Mapillary contributors); 'owner' = the name the business gives itself, taken from
// Overture Maps (dataset "meta", CDLA-Permissive 2.0, refreshed in December 2026, confidence 0.7 or more).
export const ARABIC = {
  אבולעפיה: 'ابو العافيه', // photo, Yefet 4
  'אבו סוסו': 'ابو سوسو', // owner, Yefet 9
  'אלקלחה יפו': 'الكلحة يافا', // owner, Shlomo 3
  'בית הבאר': 'بيت البئر', // owner, Shlomo 6
};
// board and lettering read on photographs: [ground, letters]
export const BOARD = {
  'הדגים של ראמי': ['#3b8fcb', '#ffffff'],
  אמזונס: ['#18191b', '#9bdc52'],
  אבולעפיה: ['#cbb99c', '#33291f'],
};
// before the city is built: names for boards that are empty or only repeat an address, and two boards that are missing
export function names(w) {
  const at = (x, z) => w.signs.find((s) => s[0] === x && s[1] === z),
    set = (x, z, t, l) => {
      const s = at(x, z);
      if (s) {
        s[5] = t;
        s[4] = 0;
        if (l) s[3] = l;
      }
    };
  set(-2270, -2578, 'مطعم ومقهى لقمه', 30); // owner, Yefet 7: the page is in Arabic only
  set(1885, -3354, 'אלקלחה יפו', 38);
  for (const s of [
    [-2353, -2486, -2.491, 42, 0, 'אבו סוסו', 7144],
    [2414, -3041, 3.002, 40, 0, 'בית הבאר', 38411],
  ])
    if (!at(s[0], s[1])) w.signs.push([...s, s[2]]);
}
