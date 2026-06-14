/** Pricing constants for the Youhap home-visit transport calculator. */
export const BASE_FARE = 100; // THB, fixed call-out fee, once per trip
export const PER_KM = 12; // THB per billable km
export const FREE_RADIUS_KM = 0.5; // first 500 m from start point is free
export const MAX_SERVICE_KM = 30; // hard service-area limit, measured one-way
export const ROUND_TRIP_DEFAULT = false; // default is one-way
