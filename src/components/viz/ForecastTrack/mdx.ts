import { FcAcf, FcBaselines, FcDecomp, FcMetrics } from './Basics';
import { FcAnomaly, FcCapstone, FcIntervals, FcNewsvendor, FcPinball } from './Decisions';
import { FcBacktest, FcSmoothing } from './Evaluation';
import { FcArma, FcColdStart, FcLags } from './Models';

/** Registers the Time Series and Forecasting track visualizations for lessons (picked up by src/mdx-components.tsx). */
export default { FcBaselines, FcDecomp, FcAcf, FcMetrics, FcBacktest, FcSmoothing, FcArma, FcLags, FcColdStart, FcIntervals, FcPinball, FcAnomaly, FcNewsvendor, FcCapstone };
