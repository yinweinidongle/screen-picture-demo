// Closest-point midpoint of two rays, with known synthetic correspondence.
export function recover(a, b, u, v) {
  const w = a.clone().sub(b),
    k = u.dot(v),
    d = u.dot(w),
    e = v.dot(w),
    div = 1 - k * k;
  if (div < 1e-10) throw new Error('Parallel rays');
  return a
    .clone()
    .addScaledVector(u, (k * e - d) / div)
    .lerp(b.clone().addScaledVector(v, (e - k * d) / div), 0.5);
}
