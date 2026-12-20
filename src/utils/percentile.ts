// Dhakal et al., CHI 2018, Table 3 and "Words per minute".
// https://userinterfaces.aalto.fi/136Mkeystrokes/
// Fit a skew-normal to the published mean, SD and skewness. These are
// model estimates, never empirical ranks. Integrate at quarter-WPM intervals.
const mean = 51.56;
const sd = 20.20;
const skew = .513;
const b = Math.cbrt(2 * skew / (4 - Math.PI));
const shift = b / Math.sqrt(1 + b*b);
const delta = shift * Math.sqrt(Math.PI / 2);
const shape = delta / Math.sqrt(1 - delta*delta);
const scale = sd / Math.sqrt(1 - shift*shift);
const location = mean - scale * shift;

function density(speed: number) {
  const z = (speed-location)/scale;
  const t = shape*z;
  // Tanh approximation to twice the standard normal CDF.
  return Math.exp(-z*z/2) * (1 + Math.tanh(Math.sqrt(2/Math.PI)*(t + .044715*t**3)));
}

const cumulative = [0];
for (let i=1; i<=1000; i++) {
  cumulative.push(cumulative[i-1] + density((i-.5)/4));
}

export function estimatedShare(wpm: number): number {
  if (!Number.isFinite(wpm) || wpm <= 0) return 0;
  return 100 * cumulative[Math.min(1000, Math.round(wpm*4))] / cumulative[1000];
}

export function shareLabel(wpm: number): string {
  const percent = estimatedShare(wpm);
  return percent < 1 ? '<1%' : percent > 99 ? '>99%' : '≈ ' + Math.round(percent) + '%';
}
