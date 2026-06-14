export interface StartPoint {
  label: string;
  lat: number;
  lng: number;
}

export type StartPointKey = 'clinic' | 'home' | 'workplace';

/** Seed coordinates for the three saved start-point presets. A fourth option, live GPS, is handled in the UI. */
export const START_POINTS: Record<StartPointKey, StartPoint> = {
  clinic: {
    label: 'คลินิก (ซอยเรวดี 57)',
    lat: 13.8562128,
    lng: 100.5038467,
  },
  home: {
    label: 'บ้าน (สุทธิสารฯ ห้วยขวาง)',
    lat: 13.7895694,
    lng: 100.5852282, // APPROX — confirm pin in Phase 2 settings
  },
  workplace: {
    label: 'ที่ทำงาน (ICS ตรงข้าม ICONSIAM)',
    lat: 13.7262704,
    lng: 100.5082479,
  },
};
