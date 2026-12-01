import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../core/services/auth';
import { StudentNavbar } from '../../shared/student-navbar/student-navbar';
import { FormsModule } from '@angular/forms';
import { CheckInService } from '../../core/services/check-in';
import { OnInit } from '@angular/core';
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
  isVerifying = false;

  // Camera scanner is off until Staff starts it.
  isScannerOpen = false;

  startScanner(): void {
    this.resetVerification();
    this.isScannerOpen = true;
  }

  stopScanner(): void {
    this.isScannerOpen = false;
  }

  // Receive the QR token without automatically checking in.
  onQrScanned(token: string): void {
    if (!this.isScannerOpen || !token) {
      return;
    }

    this.qrToken = token;
    this.stopScanner();

    // Staff must confirm the selected resource before verifying.
    this.cdr.markForCheck();
  }

  holderName = '';
  reservationId: number | null = null;

  verifyCheckIn(): void {
    const token = this.qrToken.trim();
    const resourceId = Number(this.resourceId);

    if (
      this.isVerifying ||
      !token ||
      !Number.isInteger(resourceId) ||
      resourceId <= 0
    ) {
      this.verificationStatus = 'error';
      this.verificationMessage =
        'Enter a valid QR token and resource ID.';
      return;
    }

    this.isVerifying = true;
    this.verificationStatus = 'idle';
    this.verificationMessage = '';
    this.holderName = '';
    this.reservationId = null;

    this.checkInService.verifyCheckIn({
      qr_token: token,
      resource_id: resourceId
    }).subscribe({
      next: (response) => {
        this.isVerifying = false;
        this.verificationStatus = 'success';
        this.verificationMessage = 'Reservation checked in successfully.';
        this.holderName = response.holder_name;
        this.reservationId = response.reservation_id;

        // Clear the sensitive token after successful verification.
        this.qrToken = '';
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isVerifying = false;
        this.verificationStatus = 'error';

        const backendCode = error.error?.error?.code;

        // Clear sensitive verification data.
        this.qrToken = '';
        this.holderName = '';
        this.reservationId = null;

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

        } else if (error.status === 429) {
          this.verificationMessage =
            'Too many verification attempts. Please try again later.';

        } else if (
          error.status === 400 ||
          error.status === 404 ||
          error.status === 409 ||
          error.status === 422
        ) {
          this.verificationMessage =
            'Verification failed. Please check the QR code and selected resource.';

        } else {
          this.verificationMessage =
            'Unable to verify the reservation. Please try again.';
        }

        this.cdr.markForCheck();
      }
    });
  }

  // Clear previous verification results and sensitive data.
  resetVerification(): void {
    this.verificationStatus = 'idle';
    this.verificationMessage = '';
    this.qrToken = '';
    this.holderName = '';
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
