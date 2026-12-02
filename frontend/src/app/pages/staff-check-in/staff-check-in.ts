import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../core/services/auth';
import { StudentNavbar } from '../../shared/student-navbar/student-navbar';
import { FormsModule } from '@angular/forms';
import {
  CheckInService,
  PreviewCheckInResponse
} from '../../core/services/check-in';
import { OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import {
  formatCampusDate,
  formatCampusTime
} from '../../core/utils/date-time.utils';
import { ResourceService } from '../../core/services/resource';
import { ApiResourceSummary } from '../../models/resource.model';
import { ZXingScannerModule } from '@zxing/ngx-scanner';
import { Footer } from '../../shared/footer/footer';

@Component({
  selector: 'app-staff-check-in',
  imports: [StudentNavbar, FormsModule, ZXingScannerModule, Footer],
  templateUrl: './staff-check-in.html',
  styleUrl: './staff-check-in.css'
})
export class StaffCheckIn implements OnInit {

  private auth = inject(Auth);
  private router = inject(Router);

  // Controls which verification message is displayed.
  verificationStatus: 'idle' | 'success' | 'error' = 'idle';

  // Explanation returned by the backend later.
  verificationMessage = '';

  private checkInService = inject(CheckInService);
  private cdr = inject(ChangeDetectorRef);
  private resourceService = inject(ResourceService);
  private readonly destroyRef = inject(DestroyRef);

  // Resources retrieved from FastAPI.
  resources: ApiResourceSummary[] = [];

  isLoadingResources = false;
  resourceError = '';

  ngOnInit(): void {
    this.loadResources();
  }

  loadResources(): void {
    this.isLoadingResources = true;
    this.resourceError = '';

    this.resourceService.getAllResourcesFromApi().subscribe({
      next: (resources) => {
        // Only show active campus resources.
        this.resources = resources.filter(
          resource => resource.is_active
        );

        this.isLoadingResources = false;
        this.cdr.markForCheck();
      },

      error: () => {
        this.resources = [];
        this.isLoadingResources = false;
        this.resourceError = 'Unable to load campus resources.';
        this.cdr.markForCheck();
      }
    });
  }

  qrToken = '';
  resourceId: number | null = null;

  isPreviewing = false;
  isVerifying = false;
  isScannerOpen = false;

  preview: PreviewCheckInResponse | null = null;

  private previewQrToken = '';

  reservationId: number | null = null;

  get isBusy(): boolean {
    return this.isPreviewing || this.isVerifying;
  }

  get hasPreview(): boolean {
    return this.preview !== null;
  }

  // Open the camera for a new QR scan.
  startScanner(): void {
    if (this.isBusy || this.hasPreview) {
      return;
    }

    this.resetVerification();
    this.isScannerOpen = true;
  }

  stopScanner(): void {
    this.isScannerOpen = false;
  }

  // Scanning does not automatically check in a reservation.
  onQrScanned(token: string): void {
    if (
      !this.isScannerOpen ||
      !token ||
      this.isBusy ||
      this.hasPreview
    ) {
      return;
    }

    this.qTokenChanged(token);
    this.stopScanner();
    this.cdr.markForCheck();
  }

  // Clear previous results when the QR input changes.
  qTokenChanged(token: string): void {
    if (this.isBusy) {
      return;
    }

    this.resetVerification();
    this.qrToken = token;
  }

  // Changing the resource invalidates the current preview.
  onResourceChanged(resourceId: number | null): void {
    if (this.isBusy) {
      return;
    }

    this.clearPreview();

    this.resourceId = resourceId;
    this.reservationId = null;
    this.verificationStatus = 'idle';
    this.verificationMessage = '';
  }

  // Step 1: Get reservation details before checking in.
  previewCheckIn(): void {
    if (this.isBusy || this.hasPreview) {
      return;
    }

    const token = this.qrToken.trim();
    const resourceId = Number(this.resourceId);

    if (
      !token ||
      token.length > 200 ||
      !Number.isInteger(resourceId) ||
      resourceId <= 0 ||
      !this.resources.some(resource => resource.id === resourceId)
    ) {
      this.verificationStatus = 'error';
      this.verificationMessage =
        'Enter a valid QR token and select a campus resource.';
      return;
    }

    this.stopScanner();
    this.clearPreview();

    this.isPreviewing = true;
    this.verificationStatus = 'idle';
    this.verificationMessage = '';
    this.reservationId = null;

    this.checkInService.previewCheckIn({
      qr_token: token,
      resource_id: resourceId
    }).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (response) => {
        this.isPreviewing = false;

        // Keep the preview and token only in component memory.
        this.preview = response;
        this.previewQrToken = token;

        // Remove the token from the visible input.
        this.qrToken = '';

        this.cdr.markForCheck();
      },

      error: (error: HttpErrorResponse) => {
        this.isPreviewing = false;
        this.handleVerificationError(error);
      }
    });
  }

  // Step 2: Confirm only after comparing the physical ID.
  confirmCheckIn(): void {
    if (
      this.isBusy ||
      !this.preview ||
      !this.previewQrToken
    ) {
      return;
    }

    const currentPreview = this.preview;

    this.isVerifying = true;
    this.verificationStatus = 'idle';
    this.verificationMessage = '';

    this.checkInService.verifyCheckIn({
      qr_token: this.previewQrToken,
      resource_id: currentPreview.resource_id,
      confirmation_token: currentPreview.confirmation_token
    }).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (response) => {
        this.isVerifying = false;

        this.clearPreview();
        this.qrToken = '';

        this.verificationStatus = 'success';
        this.verificationMessage =
          'Reservation checked in successfully.';

        this.reservationId = response.reservation_id;

        this.cdr.markForCheck();
      },

      error: (error: HttpErrorResponse) => {
        this.isVerifying = false;
        this.handleVerificationError(error);
      }
    });
  }

  // Cancel the preview without sending an API request.
  cancelPreview(): void {
    if (this.isBusy) {
      return;
    }

    this.stopScanner();
    this.resetVerification();
    this.cdr.markForCheck();
  }

  // Display booking times in the campus timezone.
  formatBookingTime(value: string): string {
    const date = new Date(value);

    return `${formatCampusDate(date)} ${formatCampusTime(date)}`;
  }

  // Remove sensitive preview information from component state.
  private clearPreview(): void {
    this.preview = null;
    this.previewQrToken = '';
  }

  // Handle errors without displaying raw backend messages.
  private handleVerificationError(
    error: HttpErrorResponse
  ): void {
    const backendCode = error.error?.error?.code;

    this.clearPreview();
    this.qrToken = '';
    this.reservationId = null;

    this.verificationStatus = 'error';

    if (error.status === 0) {
      this.verificationMessage =
        'Cannot connect to the server. Please try again.';

    } else if (error.status === 401) {
      this.verificationMessage =
        'Your session has expired. Please log in again.';

    } else if (backendCode === 'CSRF_FAILED') {
      this.verificationMessage =
        'Security verification failed. Please refresh the page and try again.';

    } else if (error.status === 403) {
      this.verificationMessage =
        'You do not have permission to verify reservations.';

    } else if (backendCode === 'PREVIEW_EXPIRED') {
      this.verificationMessage =
        'The check-in preview has expired. Scan the QR code again.';

    } else if (backendCode === 'INVALID_CONFIRMATION') {
      this.verificationMessage =
        'The confirmation is invalid. Scan the QR code again.';

    } else if (backendCode === 'INVALID_QR') {
      this.verificationMessage =
        'QR code is not valid.';

    } else if (backendCode === 'INVALID_STATUS') {
      this.verificationMessage =
        'This reservation is no longer eligible for check-in.';

    } else if (backendCode === 'SELF_CHECK_IN_FORBIDDEN') {
      this.verificationMessage =
        'You cannot verify your own reservation.';

    } else if (backendCode === 'CHECK_IN_WINDOW_CLOSED') {
      this.verificationMessage =
        'Check-in is only available during the allowed check-in period.';

    } else if (error.status === 422) {
      this.verificationMessage =
        'Invalid verification request. Scan the QR code again.';

    } else if (error.status === 429) {
      this.verificationMessage =
        'Too many verification attempts. Please try again later.';

    } else {
      this.verificationMessage =
        'Unable to verify the reservation. Please try again.';
    }

    this.cdr.markForCheck();
  }

  // Reset the verification flow for a new scan.
  resetVerification(): void {
    if (this.isBusy) {
      return;
    }

    this.clearPreview();
    this.verificationStatus = 'idle';
    this.verificationMessage = '';
    this.qrToken = '';
    this.reservationId = null;
  }

  // Tracks whether logout is in progress.
  isLoggingOut = false;

  // Displays an error if logout fails.
  logoutError = '';

  // Log out using the FastAPI backend.
  logout(): void {
    if (this.isLoggingOut) {
      return;
    }

    this.isLoggingOut = true;
    this.logoutError = '';

    this.auth.logout().subscribe({
      next: () => {
        this.isLoggingOut = false;

        // Navigate to login after successful logout.
        this.router.navigate(['/login']);
      },

      error: () => {
        this.isLoggingOut = false;
        this.logoutError =
          'Unable to log out. Please try again.';
      }
    });
  }

}
