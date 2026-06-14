import { describe, it, expect } from 'vitest';
import { calculateQuote, applyRounding } from './pricing.js';
import { BASE_FARE, PER_KM, FREE_RADIUS_KM, MAX_SERVICE_KM } from './config/pricing.js';

describe('calculateQuote', () => {
  it('charges only the base fare within the free radius (0.4 km)', () => {
    const result = calculateQuote({ routeDistanceMeters: 400 });
    expect(result.oneWayKm).toBeCloseTo(0.4);
    expect(result.billableKm).toBe(0);
    expect(result.distanceKm).toBe(0);
    expect(result.price).toBe(100);
    expect(result.outOfServiceArea).toBe(false);
  });

  it('prices a 5 km one-way trip as base + 4.5km * per-km = 154', () => {
    const result = calculateQuote({ routeDistanceMeters: 5000 });
    expect(result.oneWayKm).toBe(5);
    expect(result.billableKm).toBeCloseTo(4.5);
    expect(result.distanceKm).toBeCloseTo(4.5);
    expect(result.price).toBe(154);
  });

  it('prices a 5 km round trip as base + 9km * per-km = 208, charging base fare once', () => {
    const result = calculateQuote({ routeDistanceMeters: 5000, roundTrip: true });
    expect(result.distanceKm).toBeCloseTo(9);
    expect(result.price).toBe(208);
    expect(result.baseFare).toBe(BASE_FARE);
  });

  it('flags trips beyond MAX_SERVICE_KM as out of service area without blocking the price', () => {
    const result = calculateQuote({ routeDistanceMeters: 31000 });
    expect(result.oneWayKm).toBe(31);
    expect(result.outOfServiceArea).toBe(true);
    expect(result.price).toBeGreaterThan(0);
  });

  it('does not flag exactly MAX_SERVICE_KM as out of service area', () => {
    const result = calculateQuote({ routeDistanceMeters: MAX_SERVICE_KM * 1000 });
    expect(result.outOfServiceArea).toBe(false);
  });

  it('uses the configured constants', () => {
    const result = calculateQuote({ routeDistanceMeters: 1000 + FREE_RADIUS_KM * 1000 });
    expect(result.billableKm).toBeCloseTo(1);
    expect(result.price).toBe(applyRounding(BASE_FARE + 1 * PER_KM));
  });

  it('rounds prices to the nearest 1 THB', () => {
    expect(applyRounding(153.4)).toBe(153);
    expect(applyRounding(153.5)).toBe(154);
  });
});
