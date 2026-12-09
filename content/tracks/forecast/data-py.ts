// The bakery series as Python, shared by the runnable examples of several lessons. Generated from
// src/lib/forecast/data.ts so the Python and the charts always use the same numbers.
import { BAKERY } from '@/lib/forecast/data';

/** `SALES`: 140 days of simulated loaves sold, starting on a Monday; days 126–139 are the test period. */
export const BAKERY_PY = `SALES = [${BAKERY.join(', ')}]
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
TRAIN, TEST = SALES[:126], SALES[126:]`;
