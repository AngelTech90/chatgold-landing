// Device budget: pure, so the limits are unit-tested and never drift.

export const PHONE_BREAKPOINT = 720;

export interface DeviceInput {
  width: number;
  dpr: number;
  cores: number;
  reducedMotion: boolean;
}

export type Detail = "low" | "high";

export interface Budget {
  phone: boolean;
  weak: boolean;
  pixelRatio: number;
  particles: number;
  detail: Detail;
  /** How many views may animate at once. */
  maxViews: number;
}

export function budgetFor(device: DeviceInput): Budget {
  const phone = device.width < PHONE_BREAKPOINT;
  const weak = device.cores <= 2;
  const cap = weak ? 1.25 : phone ? 1.5 : 1.75;
  const particles = (phone ? 700 : 2000) / (weak ? 2 : 1);
  return {
    phone,
    weak,
    pixelRatio: Math.min(Math.max(device.dpr, 1), cap),
    particles,
    detail: phone || weak ? "low" : "high",
    maxViews: device.reducedMotion ? 0 : phone || weak ? 2 : 4,
  };
}

export function readDevice(): DeviceInput {
  return {
    width: window.innerWidth,
    dpr: window.devicePixelRatio || 1,
    cores: navigator.hardwareConcurrency || 4,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}
