import { DEFAULT_PRICING_CONSTANTS, type PricingConstants } from './pricing.js';
import { START_POINTS, type StartPoint, type StartPointKey } from './startPoints.js';

export interface Settings {
  pricing: PricingConstants;
  startPoints: Record<StartPointKey, StartPoint>;
}

export const DEFAULT_SETTINGS: Settings = {
  pricing: DEFAULT_PRICING_CONSTANTS,
  startPoints: START_POINTS,
};
