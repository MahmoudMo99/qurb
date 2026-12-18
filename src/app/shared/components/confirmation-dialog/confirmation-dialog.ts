import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

import { LucideAlertTriangle } from '@lucide/angular';

@Component({
  selector: 'app-confirmation-dialog',
  imports: [LucideAlertTriangle],
  templateUrl: './confirmation-dialog.html',
  styleUrl: './confirmation-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmationDialog {
  readonly title = input('تأكيد الإجراء');
  readonly message = input.required<string>();

  readonly confirmLabel = input('تأكيد');
  readonly cancelLabel = input('إلغاء');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    const element = this.dialog().nativeElement;

    if (!element.open) {
      element.showModal();
    }
  }

  confirm(): void {
    this.dialog().nativeElement.close();
    this.confirmed.emit();
  }

  cancel(): void {
    this.dialog().nativeElement.close();
    this.cancelled.emit();
  }

  onCancel(event: Event): void {
    event.preventDefault();
    this.cancel();
  }
}
