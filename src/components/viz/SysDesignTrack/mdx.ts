import { SdDesignView, SdEstimateView, SdLabelView, SdSlateView } from './Framing';
import { SdCapstoneView, SdExploreView, SdFraudView, SdRankingView, SdRetrainView, SdRolloutView } from './Operations';
import { SdFreshnessView, SdFunnelView, SdServingView } from './Serving';

/** Registers the ML system design track visualizations for lessons (picked up by src/mdx-components.tsx). */
export default {
  SdDesignView,
  SdSlateView,
  SdEstimateView,
  SdLabelView,
  SdFreshnessView,
  SdServingView,
  SdFunnelView,
  SdRolloutView,
  SdRetrainView,
  SdFraudView,
  SdExploreView,
  SdRankingView,
  SdCapstoneView,
};
