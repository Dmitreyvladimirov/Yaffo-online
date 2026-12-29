// The same hash as in the facade shader, in single precision.
export const F = Math.fround,
  fr = (x) => F(x - Math.floor(x));
export const hh = (x, y) => {
  x = fr(F(F(x) * F(123.34)));
  y = fr(F(F(y) * F(456.21)));
  const d = F(F(x * F(x + F(45.32))) + F(y * F(y + F(45.32))));
  return fr(F(F(x + d) * F(y + d)));
};
