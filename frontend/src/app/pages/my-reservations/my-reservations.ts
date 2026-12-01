import {
  Component,
  inject,
  HostListener,
  ElementRef,
  ViewChild,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReservationService } from '../../core/services/reservation';
import { Reservation, ReservationStatus } from '../../models/reservation.model';
import { StudentNavbar } from '../../shared/student-navbar/student-navbar';
import { ResourceService } from '../../core/services/resource';
import { forkJoin } from 'rxjs';
import { Footer } from '../../shared/footer/footer';
import {
  formatCampusDate,
  formatCampusTime
} from '../../core/utils/date-time.utils';

@Component({
  selector: 'app-my-reservations',
  imports: [RouterLink, StudentNavbar, Footer],
  templateUrl: './my-reservations.html',
  styleUrl: './my-reservations.css'
})

export class MyReservations implements OnInit {

  @HostListener('document:keydown.escape')
  onEscapePressed(): void {
    if (this.showCancelModal) {
      this.closeCancelModal();
    }
  }

  @HostListener('document:keydown', ['$event'])
  onTabPressed(event: Event): void {
    if (!(event instanceof KeyboardEvent) || event.key !== 'Tab') {
      return;
    }
    if (!this.showCancelModal || !this.cancelDialog) {
      return;
    }

    const dialog = this.cancelDialog.nativeElement;

    const focusableElements = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter(element => element.getClientRects().length > 0);

    if (focusableElements.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];
    const active = document.activeElement;

    if (!dialog.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && (active === first || active === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  @ViewChild('cancelDialog')
  cancelDialog?: ElementRef<HTMLElement>;

  // Frontend-only loading and error states.
  isLoading = false;

  // Prevent duplicate cancellation requests.
  isCancelling = false;

  errorMessage = '';

  private cancelTrigger: HTMLElement | null = null;

  private reservationService = inject(ReservationService);

  private resourceService = inject(ResourceService);

  // Reservations loaded from FastAPI.
  reservations: Reservation[] = [];

  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.loadReservations();
  }

  loadReservations(): void {
    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({
      reservations: this.reservationService.getAllReservationsFromApi(),
      resources: this.resourceService.getAllResourcesFromApi()
    }).subscribe({
      next: ({ reservations, resources }) => {

        this.reservations = reservations.map(reservation => {
          const resource = resources.find(
            item => item.id === reservation.resource_id
          );

          return {
            id: reservation.id,
            resourceName: resource?.name ?? 'Unknown Resource',
            location: resource?.location ?? 'Location unavailable',
            date: formatCampusDate(reservation.start_time),
            startTime: formatCampusTime(reservation.start_time),
            endTime: formatCampusTime(reservation.end_time),
            startDateTime: reservation.start_time,
            status: reservation.status as ReservationStatus
          };
        });

        this.isLoading = false;
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isLoading = false;
        this.reservations = [];

        this.errorMessage =
          error.status === 401
            ? 'Your session has expired. Please log in again.'
            : 'Unable to load your reservations. Please try again.';

        this.cdr.markForCheck();
      }
    });
  }

  selectedFilter = 'All';

  // Displays feedback about cancellation attempts.
  cancellationMessage = '';

  // Controls whether the cancellation modal is visible.
  showCancelModal = false;

  // Stores the reservation selected for cancellation.
  reservationToCancel: Reservation | null = null;

  // A confirmed reservation can only be cancelled before its start time.
  canCancelReservation(reservation: Reservation): boolean {
    return reservation.status === 'CONFIRMED' &&
      new Date(reservation.startDateTime).getTime() > Date.now();
  }

  // Open the confirmation modal.
  openCancelModal(reservation: Reservation): void {
    if (!this.canCancelReservation(reservation)) {
      return;
    }

    this.cancelTrigger = document.activeElement as HTMLElement;
    this.reservationToCancel = reservation;
    this.cancellationMessage = '';
    this.showCancelModal = true;

    // Focus the dialog after Angular renders it.
    setTimeout(() => {
      this.cancelDialog?.nativeElement.focus();
    });
  }

  // Close the modal without changing the reservation.
  closeCancelModal(): void {
    this.showCancelModal = false;
    this.reservationToCancel = null;

    // Return focus to the button that opened the dialog.
    setTimeout(() => {
      this.cancelTrigger?.focus();
      this.cancelTrigger = null;
    });
  }

  confirmCancellation(): void {
    if (!this.reservationToCancel || this.isCancelling) {
      return;
    }

    // Recheck eligibility before sending the cancellation request.
    if (!this.canCancelReservation(this.reservationToCancel)) {
      this.cancellationMessage =
        'This reservation can no longer be cancelled.';
      return;
    }
    const reservationId = this.reservationToCancel.id;
    this.isCancelling = true;
    this.cancellationMessage = '';

    this.reservationService.cancelReservation(reservationId).subscribe({
      next: (response) => {
        // Update the status only after FastAPI confirms cancellation.
        this.reservations = this.reservations.map(reservation =>
          reservation.id === response.id
            ? { ...reservation, status: 'CANCELLED' }
            : reservation
        );

        this.isCancelling = false;
        this.cancellationMessage = 'Reservation cancelled successfully.';
        this.closeCancelModal();
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isCancelling = false;

        const backendCode = error.error?.error?.code;

        if (error.status === 0) {
          this.cancellationMessage =
            'Cannot connect to the server. Please try again.';

        } else if (error.status === 401) {
          this.cancellationMessage =
            'Your session has expired. Please log in again.';

        } else if (backendCode === 'CSRF_FAILED') {
          this.cancellationMessage =
            'Security verification failed. Please refresh the page and try again.';

        } else if (error.status === 403) {
          this.cancellationMessage =
            'You do not have permission to cancel this reservation.';

        } else if (error.status === 404) {
          this.cancellationMessage =
            'The reservation was not found.';

        } else if (backendCode === 'CANCELLATION_WINDOW_CLOSED') {
          this.cancellationMessage =
            'Reservations cannot be cancelled after their start time.';

        } else if (backendCode === 'INVALID_STATUS') {
          this.cancellationMessage =
            'This reservation can no longer be cancelled.';

        } else {
          this.cancellationMessage =
            'Unable to cancel the reservation. Please try again.';
        }

        this.cdr.markForCheck();
      }
    });
  }

  selectFilter(filter: string): void {
    this.selectedFilter = filter;
  }

  get filteredReservations(): Reservation[] {
    const now = new Date();

    return this.reservations.filter(reservation => {
      const start = new Date(reservation.startDateTime);

      if (this.selectedFilter === 'Upcoming') {
        return reservation.status === 'CONFIRMED'
          && start > now;
      }

      if (this.selectedFilter === 'Completed') {
        return reservation.status === 'CHECKED_IN';
      }

      if (this.selectedFilter === 'Cancelled') {
        return reservation.status === 'CANCELLED';
      }

      return true;
    });
  }
}
