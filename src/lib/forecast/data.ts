// Fixed data for the Time Series and Forecasting track (T.16).
//
// BAKERY is a simulated daily series: loaves sold by one bakery over 140 days (20 weeks), starting on a Monday.
// It was generated once with NumPy 2.5.3 (`default_rng(16)`): 120 + 0.25·t + a day-of-week effect
// (Mon −14, Tue −11, Wed −7, Thu −2, Fri +9, Sat +18, Sun +7) + normal noise with standard deviation 5, rounded.
// The lessons label it as simulated. The last 14 days are the test period ("the future") in every lesson.
//
// AIR is the classic monthly airline passengers series (thousands of international passengers, January 1949 to
// December 1960), from Box, Jenkins and Reinsel, "Time Series Analysis: Forecasting and Control", series G; it is
// R's `datasets::AirPassengers` (144 values, sum 40363).

export const BAKERY: readonly number[] = [
  103, 112, 119, 124, 139, 137, 131, 106, 104, 112, 121, 127, 140, 136, 112, 116, 119, 121, 124, 148, 124, 112, 114,
  119, 125, 134, 149, 127, 117, 108, 126, 123, 139, 154, 125, 113, 121, 127, 134, 142, 151, 138, 118, 120, 129, 130,
  144, 158, 145, 117, 121, 129, 128, 133, 146, 143, 119, 121, 131, 127, 155, 153, 141, 132, 120, 127, 134, 141, 153,
  147, 124, 127, 136, 146, 155, 146, 153, 129, 131, 128, 136, 148, 152, 154, 131, 130, 130, 146, 154, 166, 147, 141,
  131, 146, 131, 154, 162, 139, 127, 128, 131, 139, 149, 165, 155, 134, 131, 137, 153, 155, 165, 152, 137, 142, 145,
  149, 162, 166, 160, 131, 140, 148, 143, 164, 171, 152, 129, 132, 140, 152, 163, 177, 171, 137, 132, 139, 142, 160,
  170, 168,
];

/** Days in the bakery's test period (two weeks), and the length of its history before that. */
export const TEST_DAYS = 14;
export const TRAIN_DAYS = BAKERY.length - TEST_DAYS;
export const WEEK = 7;
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const dayName = (t: number) => DAY_NAMES[t % 7]!;

export const AIR: readonly number[] = [
  112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114,
  140, 145, 150, 178, 163, 172, 178, 199, 199, 184, 162, 146, 166, 171, 180, 193, 181, 183, 218, 230, 242, 209, 191,
  172, 194, 196, 196, 236, 235, 229, 243, 264, 272, 237, 211, 180, 201, 204, 188, 235, 227, 234, 264, 302, 293, 259,
  229, 203, 229, 242, 233, 267, 269, 270, 315, 364, 347, 312, 274, 237, 278, 284, 277, 317, 313, 318, 374, 413, 405,
  355, 306, 271, 306, 315, 301, 356, 348, 355, 422, 465, 467, 404, 347, 305, 336, 340, 318, 362, 348, 363, 435, 491,
  505, 404, 359, 310, 337, 360, 342, 406, 396, 420, 472, 548, 559, 463, 407, 362, 405, 417, 391, 419, 461, 472, 535,
  622, 606, 508, 461, 390, 432,
];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** Seeded uniform random numbers in [0, 1) (mulberry32), so every simulation in the track is reproducible. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded standard normal draws (Box–Muller on mulberry32). */
export function gaussian(seed: number): () => number {
  const u = rng(seed);
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const s = spare;
      spare = null;
      return s;
    }
    let a = 0;
    while (a === 0) a = u();
    const b = u();
    const r = Math.sqrt(-2 * Math.log(a));
    spare = r * Math.sin(2 * Math.PI * b);
    return r * Math.cos(2 * Math.PI * b);
  };
}

export const mean = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
export const round = (x: number, digits = 2) => {
  const f = 10 ** digits;
  return Math.round(x * f) / f;
};
