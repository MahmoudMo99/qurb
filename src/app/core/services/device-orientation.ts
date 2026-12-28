import { Injectable, signal } from '@angular/core';

import { DeviceHeading, DeviceOrientationStatus } from '../models/qibla.model';

interface CompassOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

type OrientationEventConstructor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

@Injectable({
  providedIn: 'root',
})
export class DeviceOrientationService {
  private readonly headingState = signal<DeviceHeading | null>(null);
  private readonly statusState = signal<DeviceOrientationStatus>('idle');

  readonly heading = this.headingState.asReadonly();
  readonly status = this.statusState.asReadonly();

  private listening = false;
  private sessionId = 0;

  private readingTimeout: ReturnType<typeof setTimeout> | null = null;

  async start(): Promise<void> {
    if (this.listening || this.statusState() === 'requesting') {
      return;
    }

    const sessionId = ++this.sessionId;

    this.headingState.set(null);

    if (typeof window === 'undefined') {
      this.statusState.set('unsupported');
      return;
    }

    if (!window.isSecureContext) {
      this.statusState.set('insecure-context');
      return;
    }

    if (typeof DeviceOrientationEvent === 'undefined') {
      this.statusState.set('unsupported');
      return;
    }

    this.statusState.set('requesting');

    try {
      const orientationEvent = DeviceOrientationEvent as OrientationEventConstructor;

      if (typeof orientationEvent.requestPermission === 'function') {
        const permission = await orientationEvent.requestPermission();

        if (sessionId !== this.sessionId) {
          return;
        }

        if (permission !== 'granted') {
          this.statusState.set('permission-denied');
          return;
        }
      }

      if (sessionId !== this.sessionId) {
        return;
      }

      this.statusState.set('waiting');
      this.listening = true;

      window.addEventListener('deviceorientationabsolute', this.handleOrientation);

      window.addEventListener('deviceorientation', this.handleOrientation);

      this.scheduleReadingTimeout();
    } catch (error) {
      if (sessionId !== this.sessionId) {
        return;
      }

      this.removeListeners();

      const permissionDenied = error instanceof DOMException && error.name === 'NotAllowedError';

      this.statusState.set(permissionDenied ? 'permission-denied' : 'error');
    }
  }

  stop(): void {
    this.sessionId++;

    this.removeListeners();

    this.headingState.set(null);
    this.statusState.set('idle');
  }

  private readonly handleOrientation = (event: DeviceOrientationEvent): void => {
    if (!this.listening) {
      return;
    }

    const heading = this.extractHeading(event as CompassOrientationEvent);

    if (!heading) {
      return;
    }

    const currentHeading = this.headingState();

    if (currentHeading?.source === 'absolute-orientation' && heading.source === 'webkit-compass') {
      return;
    }

    this.headingState.set(heading);
    this.statusState.set('active');

    this.scheduleReadingTimeout();
  };

  private extractHeading(event: CompassOrientationEvent): DeviceHeading | null {
    const screenAngle = this.getScreenAngle();

    if (
      event.absolute === true &&
      typeof event.alpha === 'number' &&
      Number.isFinite(event.alpha)
    ) {
      return {
        heading: this.normalizeAngle(360 - event.alpha + screenAngle),
        source: 'absolute-orientation',
        reference: 'unknown',
        accuracy: null,
      };
    }

    if (
      typeof event.webkitCompassHeading === 'number' &&
      Number.isFinite(event.webkitCompassHeading) &&
      event.webkitCompassHeading >= 0 &&
      event.webkitCompassHeading <= 360
    ) {
      const accuracy = event.webkitCompassAccuracy;

      if (typeof accuracy === 'number' && accuracy < 0) {
        return null;
      }

      return {
        heading: this.normalizeAngle(event.webkitCompassHeading + screenAngle),
        source: 'webkit-compass',
        reference: 'unknown',
        accuracy: typeof accuracy === 'number' && Number.isFinite(accuracy) ? accuracy : null,
      };
    }

    return null;
  }

  private getScreenAngle(): number {
    return window.screen.orientation?.angle ?? 0;
  }

  private normalizeAngle(angle: number): number {
    return ((angle % 360) + 360) % 360;
  }

  private scheduleReadingTimeout(): void {
    this.clearReadingTimeout();

    this.readingTimeout = setTimeout(() => {
      this.removeListeners();
      this.headingState.set(null);
      this.statusState.set('unavailable');
    }, 5000);
  }

  private clearReadingTimeout(): void {
    if (this.readingTimeout !== null) {
      clearTimeout(this.readingTimeout);
      this.readingTimeout = null;
    }
  }

  private removeListeners(): void {
    this.clearReadingTimeout();

    if (typeof window !== 'undefined') {
      window.removeEventListener('deviceorientationabsolute', this.handleOrientation);

      window.removeEventListener('deviceorientation', this.handleOrientation);
    }

    this.listening = false;
  }
}
