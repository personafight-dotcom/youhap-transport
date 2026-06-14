import {
  BASE_FARE,
  PER_KM,
  FREE_RADIUS_KM,
  MAX_SERVICE_KM,
} from './config/pricing.js';

export interface PricingConstants {
  baseFare: number;
  perKm: number;
  freeRadiusKm: number;
  maxServiceKm: number;
}

export const DEFAULT_PRICING_CONSTANTS: PricingConstants = {
  baseFare: BASE_FARE,
  perKm: PER_KM,
  freeRadiusKm: FREE_RADIUS_KM,
  maxServiceKm: MAX_SERVICE_KM,
};

export interface QuoteInput {
  /** Real-road one-way driving distance, in metres (from ORS summary.distance). */
  routeDistanceMeters: number;
  /** Per-trip toggle. Doubles only the billable distance, not the base fare. */
  roundTrip?: boolean;
  /** Override the default pricing constants (e.g. from saved settings). */
  constants?: PricingConstants;
}

export interface QuoteResult {
  oneWayKm: number;
  billableKm: number;
  distanceKm: number;
  baseFare: number;
  perKm: number;
  price: number;
  /** true if oneWayKm exceeds maxServiceKm; price is still computed for manual override. */
  outOfServiceArea: boolean;
}

/** Rounds a price to the nearest 1 THB. */
export function applyRounding(price: number): number {
  return Math.round(price);
}

/**
 * Pure pricing function — implements the formula in CLAUDE.md.
 * No network calls, no side effects.
 */
export function calculateQuote(input: QuoteInput): QuoteResult {
  const { routeDistanceMeters, roundTrip = false, constants = DEFAULT_PRICING_CONSTANTS } = input;
  const { baseFare, perKm, freeRadiusKm, maxServiceKm } = constants;

  const oneWayKm = routeDistanceMeters / 1000;
  const billableKm = Math.max(0, oneWayKm - freeRadiusKm);
  const distanceKm = roundTrip ? billableKm * 2 : billableKm;
  const price = applyRounding(baseFare + distanceKm * perKm);

  return {
    oneWayKm,
    billableKm,
    distanceKm,
    baseFare,
    perKm,
    price,
    outOfServiceArea: oneWayKm > maxServiceKm,
  };
}
