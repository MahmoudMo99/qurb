import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { DeviceHeading, QiblaDirection } from '../../../../core/models/qibla.model';

@Component({
  selector: 'app-qibla-compass',
  templateUrl: './qibla-compass.html',
  styleUrl: './qibla-compass.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QiblaCompass {
  readonly direction = input<QiblaDirection | null>(null);
  readonly deviceHeading = input<DeviceHeading | null>(null);

  readonly isLive = computed(() => this.deviceHeading() !== null);

  readonly bearing = computed(() => this.direction()?.bearing ?? null);

  readonly displayBearing = computed(() => {
    const bearing = this.bearing();

    return bearing === null ? null : Math.round(bearing) % 360;
  });

  readonly heading = computed(() => this.deviceHeading()?.heading ?? 0);

  readonly compassRotation = computed(() => -this.heading());

  readonly relativeAngle = computed(() => {
    const bearing = this.bearing();

    if (bearing === null) {
      return null;
    }

    return this.normalizeSignedAngle(bearing - this.heading());
  });

  readonly isNearAlignment = computed(() => {
    const angle = this.relativeAngle();

    return this.isLive() && angle !== null && Math.abs(angle) <= 5;
  });

  readonly hasTrueNorthReference = computed(() => this.deviceHeading()?.reference === 'true-north');

  readonly ticks = Array.from({ length: 72 }, (_, index) => ({
    angle: index * 5,
    major: index % 6 === 0,
  }));

  readonly cardinalDirections = [
    { label: 'N', x: 170, y: 74 },
    { label: 'E', x: 270, y: 170 },
    { label: 'S', x: 170, y: 266 },
    { label: 'W', x: 70, y: 170 },
  ];

  private normalizeSignedAngle(angle: number): number {
    return ((((angle + 180) % 360) + 360) % 360) - 180;
  }
}
