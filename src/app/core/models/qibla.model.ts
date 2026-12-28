export interface QiblaCoordinates {
  latitude: number;
  longitude: number;
}

export interface QiblaDirection {
  bearing: number;
  direction: string;
}

export type DeviceOrientationStatus =
  | 'idle'
  | 'requesting'
  | 'waiting'
  | 'active'
  | 'unsupported'
  | 'insecure-context'
  | 'permission-denied'
  | 'unavailable'
  | 'error';

export type DeviceHeadingSource = 'absolute-orientation' | 'webkit-compass';

export type DeviceHeadingReference = 'true-north' | 'unknown';

export interface DeviceHeading {
  heading: number;
  source: DeviceHeadingSource;
  reference: DeviceHeadingReference;
  accuracy: number | null;
}
