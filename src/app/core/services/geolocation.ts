import { Injectable } from '@angular/core';

import { PrayerCoordinates } from '../models/prayer-times.model';

export type GeolocationErrorCode =
  | 'unsupported'
  | 'insecure-context'
  | 'permission-denied'
  | 'position-unavailable'
  | 'timeout'
  | 'unknown';

export class GeolocationError extends Error {
  constructor(
    readonly code: GeolocationErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'GeolocationError';
  }
}

@Injectable({
  providedIn: 'root',
})
export class GeolocationService {
  getCurrentPosition(options: PositionOptions = {}): Promise<PrayerCoordinates> {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new GeolocationError('unsupported', 'المتصفح لا يدعم تحديد الموقع الحالي.'));
        return;
      }

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        reject(new GeolocationError('insecure-context', 'يتطلب تحديد الموقع اتصالًا آمنًا HTTPS.'));

        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            label: 'موقعك الحالي',
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          reject(this.mapError(error));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 600000,
          ...options,
        },
      );
    });
  }

  private mapError(error: GeolocationPositionError): GeolocationError {
    switch (error.code) {
      case 1:
        return new GeolocationError(
          'permission-denied',
          'يرجى السماح بالوصول إلى موقعك من إعدادات المتصفح.',
        );

      case 2:
        return new GeolocationError(
          'position-unavailable',
          'تعذر تحديد موقعك الحالي. يرجى المحاولة مرة أخرى.',
        );

      case 3:
        return new GeolocationError(
          'timeout',
          'استغرق تحديد الموقع وقتًا طويلًا. يرجى المحاولة مرة أخرى.',
        );

      default:
        return new GeolocationError('unknown', 'حدث خطأ أثناء تحديد موقعك.');
    }
  }
}
