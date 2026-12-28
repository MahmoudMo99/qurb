import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';

import {
  LucideCircleAlert,
  LucideCompass,
  LucideInfo,
  LucideLocateFixed,
  LucideMapPin,
  LucideNavigation,
  LucideShieldCheck,
  LucideSmartphone,
} from '@lucide/angular';

import { QiblaCoordinates } from '../../../../core/models/qibla.model';
import { DeviceOrientationService } from '../../../../core/services/device-orientation';
import { GeolocationError, GeolocationService } from '../../../../core/services/geolocation';
import { QiblaService } from '../../../../core/services/qibla';
import { QiblaCompass } from '../../components/qibla-compass/qibla-compass';

@Component({
  selector: 'app-qibla',
  imports: [
    QiblaCompass,
    LucideCircleAlert,
    LucideCompass,
    LucideInfo,
    LucideLocateFixed,
    LucideMapPin,
    LucideNavigation,
    LucideShieldCheck,
    LucideSmartphone,
  ],
  templateUrl: './qibla.html',
  styleUrl: './qibla.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Qibla {
  private readonly locationStorageKey = 'qurb_qibla_location';

  private readonly geolocationService = inject(GeolocationService);
  private readonly qiblaService = inject(QiblaService);
  private readonly orientationService = inject(DeviceOrientationService);
  private readonly destroyRef = inject(DestroyRef);

  private destroyed = false;

  readonly coordinates = signal<QiblaCoordinates | null>(null);
  readonly isDetectingLocation = signal(false);
  readonly isRestoredLocation = signal(false);

  readonly locationMessage = signal('');
  readonly storageMessage = signal('');

  readonly deviceHeading = this.orientationService.heading;
  readonly orientationStatus = this.orientationService.status;

  readonly direction = computed(() => {
    const coordinates = this.coordinates();

    return coordinates ? this.qiblaService.calculateDirection(coordinates) : null;
  });

  readonly hasLocation = computed(() => this.coordinates() !== null);

  readonly isCompassActive = computed(() => this.orientationStatus() === 'active');

  readonly isCompassLoading = computed(() => {
    const status = this.orientationStatus();

    return status === 'requesting' || status === 'waiting';
  });

  readonly isLocationStale = computed(
    () =>
      this.hasLocation() &&
      (this.isRestoredLocation() || this.isDetectingLocation() || !!this.locationMessage()),
  );

  readonly isCompassUnavailable = computed(() => {
    const status = this.orientationStatus();

    return status === 'unsupported' || status === 'insecure-context';
  });

  readonly canEnableCompass = computed(
    () =>
      !!this.direction() &&
      !this.isDetectingLocation() &&
      !this.isLocationStale() &&
      !this.isCompassUnavailable(),
  );

  readonly locationStatusLabel = computed(() => {
    if (this.isDetectingLocation()) {
      return 'جاري تحديث الموقع';
    }

    if (this.isLocationStale()) {
      return 'آخر موقع محدد';
    }

    return 'تم تحديد الموقع';
  });

  readonly compassActionLabel = computed(() => {
    switch (this.orientationStatus()) {
      case 'requesting':
        return 'إلغاء طلب التشغيل';

      case 'waiting':
        return 'إلغاء الانتظار';

      case 'active':
        return 'إيقاف البوصلة المباشرة';

      case 'permission-denied':
      case 'unavailable':
      case 'error':
        return 'إعادة محاولة تشغيل البوصلة';

      default:
        return 'تشغيل البوصلة المباشرة';
    }
  });

  readonly isOrientationError = computed(() => {
    const status = this.orientationStatus();

    return status === 'permission-denied' || status === 'error';
  });

  readonly orientationMessage = computed(() => {
    switch (this.orientationStatus()) {
      case 'requesting':
        return 'يرجى السماح بالوصول إلى مستشعرات الاتجاه عند طلب الإذن.';

      case 'waiting':
        return 'جاري قراءة اتجاه الجهاز. ضع هاتفك بشكل مستوٍ.';

      case 'unsupported':
        return 'متصفحك لا يدعم البوصلة المباشرة. يمكنك الاستفادة من زاوية القبلة الثابتة.';

      case 'insecure-context':
        return 'تحتاج البوصلة المباشرة إلى اتصال آمن HTTPS لكي تعمل.';

      case 'permission-denied':
        return 'لم يتم السماح بالوصول إلى مستشعرات الاتجاه. تحقق من إعدادات المتصفح والجهاز ثم أعد المحاولة.';

      case 'unavailable':
        return 'لم تصل قراءة صالحة من مستشعر الاتجاه. تأكد من دعم جهازك للبوصلة أو استخدم الاتجاه الثابت.';

      case 'error':
        return 'تعذر تشغيل البوصلة المباشرة. يرجى إعادة المحاولة.';

      default:
        return '';
    }
  });

  constructor() {
    this.restoreSavedLocation();

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.orientationService.stop();
    });
  }

  async useCurrentLocation(): Promise<void> {
    if (this.isDetectingLocation()) {
      return;
    }

    this.orientationService.stop();
    this.locationMessage.set('');
    this.isDetectingLocation.set(true);

    try {
      const coordinates = await this.geolocationService.getCurrentPosition({
        maximumAge: 0,
      });

      if (this.destroyed) {
        return;
      }

      const direction = this.qiblaService.calculateDirection(coordinates);

      if (!direction) {
        this.setLocationFailure('تعذر حساب اتجاه القبلة من هذه الإحداثيات.');

        return;
      }

      const currentCoordinates: QiblaCoordinates = {
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      };

      this.coordinates.set(currentCoordinates);
      this.isRestoredLocation.set(false);
      this.saveLocation(currentCoordinates);
    } catch (error) {
      if (this.destroyed) {
        return;
      }

      this.setLocationFailure(
        error instanceof GeolocationError ? error.message : 'تعذر تحديد موقعك الحالي.',
      );
    } finally {
      if (!this.destroyed) {
        this.isDetectingLocation.set(false);
      }
    }
  }

  async enableCompass(): Promise<void> {
    if (!this.canEnableCompass() || this.isCompassLoading() || this.isCompassActive()) {
      return;
    }

    this.orientationService.stop();

    await this.orientationService.start();
  }

  disableCompass(): void {
    this.orientationService.stop();
  }

  clearSavedLocation(): void {
    if (this.isDetectingLocation()) {
      return;
    }

    try {
      localStorage.removeItem(this.locationStorageKey);
    } catch {
      this.storageMessage.set('تعذر حذف الموقع المحفوظ من جهازك.');

      return;
    }

    this.orientationService.stop();
    this.coordinates.set(null);
    this.isRestoredLocation.set(false);
    this.locationMessage.set('');
    this.storageMessage.set('');
  }

  @HostListener('document:visibilitychange')
  onVisibilityChange(): void {
    if (document.hidden) {
      this.pauseCompass();
    }
  }

  @HostListener('window:pagehide')
  onPageHide(): void {
    this.pauseCompass();
  }

  private restoreSavedLocation(): void {
    try {
      const stored = localStorage.getItem(this.locationStorageKey);

      if (!stored) {
        return;
      }

      const coordinates = JSON.parse(stored) as QiblaCoordinates;

      if (!coordinates || !this.qiblaService.calculateDirection(coordinates)) {
        return;
      }

      this.coordinates.set({
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      });

      this.isRestoredLocation.set(true);
    } catch {
      return;
    }
  }

  private saveLocation(coordinates: QiblaCoordinates): void {
    try {
      localStorage.setItem(this.locationStorageKey, JSON.stringify(coordinates));

      this.storageMessage.set('');
    } catch {
      this.storageMessage.set('تم تحديد موقعك، لكن تعذر حفظ الموقع الجديد للاستخدام لاحقًا.');
    }
  }

  private setLocationFailure(message: string): void {
    this.locationMessage.set(
      this.hasLocation()
        ? `${message} الاتجاه المعروض محسوب من آخر موقع تم تحديده بنجاح.`
        : message,
    );
  }

  private pauseCompass(): void {
    if (this.isCompassActive() || this.isCompassLoading()) {
      this.orientationService.stop();
    }
  }
}
