import { Injectable } from '@angular/core';

import { QiblaCoordinates, QiblaDirection } from '../models/qibla.model';

@Injectable({
  providedIn: 'root',
})
export class QiblaService {
  private readonly kaabaCoordinates: QiblaCoordinates = {
    latitude: 21.422487,
    longitude: 39.826206,
  };

  calculateDirection(coordinates: QiblaCoordinates): QiblaDirection | null {
    if (!this.isValidCoordinates(coordinates)) {
      return null;
    }

    const latitude = this.toRadians(coordinates.latitude);
    const kaabaLatitude = this.toRadians(this.kaabaCoordinates.latitude);

    const longitudeDifference = this.toRadians(
      this.kaabaCoordinates.longitude - coordinates.longitude,
    );

    const y = Math.sin(longitudeDifference);

    const x =
      Math.cos(latitude) * Math.tan(kaabaLatitude) -
      Math.sin(latitude) * Math.cos(longitudeDifference);

    if (Math.hypot(x, y) < 1e-12) {
      return null;
    }

    const bearing = this.normalizeAngle(this.toDegrees(Math.atan2(y, x)));

    return {
      bearing,
      direction: this.getDirectionLabel(bearing),
    };
  }

  private isValidCoordinates(coordinates: QiblaCoordinates): boolean {
    return (
      Number.isFinite(coordinates.latitude) &&
      Number.isFinite(coordinates.longitude) &&
      coordinates.latitude >= -90 &&
      coordinates.latitude <= 90 &&
      coordinates.longitude >= -180 &&
      coordinates.longitude <= 180
    );
  }

  private getDirectionLabel(bearing: number): string {
    const directions = [
      'الشمال',
      'الشمال الشرقي',
      'الشرق',
      'الجنوب الشرقي',
      'الجنوب',
      'الجنوب الغربي',
      'الغرب',
      'الشمال الغربي',
    ];

    const index = Math.round(bearing / 45) % 8;

    return directions[index];
  }

  private normalizeAngle(angle: number): number {
    return ((angle % 360) + 360) % 360;
  }

  private toRadians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }

  private toDegrees(radians: number): number {
    return (radians * 180) / Math.PI;
  }
}
