import { ConfoundView, DagView, PotentialOutcomesView } from './Foundations';
import { BalanceView, PropensityView, RegressionView, SimpsonView, SpillView } from './Adjust';
import { DidView, IvView, RddView } from './Quasi';
import { CausalCapstoneView, DoublyRobustView, UpliftView } from './Ml';

/** Registers the Causal inference track visualizations (picked up by src/mdx-components.tsx). */
export default {
  ConfoundView,
  PotentialOutcomesView,
  DagView,
  BalanceView,
  SpillView,
  SimpsonView,
  RegressionView,
  PropensityView,
  DidView,
  IvView,
  RddView,
  UpliftView,
  DoublyRobustView,
  CausalCapstoneView,
};
