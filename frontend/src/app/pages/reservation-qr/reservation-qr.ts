import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  ReservationService,
  ReservationDetailResponse
} from '../../core/services/reservation';
import { StudentNavbar } from '../../shared/student-navbar/student-navbar';
import { DatePipe } from '@angular/common';
import { QRCodeComponent } from 'angularx-qrcode';
import { Footer } from '../../shared/footer/footer';

@Component({
  selector: 'app-reservation-qr',
  imports: [RouterLink, StudentNavbar, DatePipe, QRCodeComponent, Footer],
  templateUrl: './reservation-qr.html',
  styleUrl: './reservation-qr.css'
})
export class ReservationQr implements OnInit {

  private route = inject(ActivatedRoute);
  private reservationService = inject(ReservationService);
  private cdr = inject(ChangeDetectorRef);

  reservation: ReservationDetailResponse | null = null;

  isLoading = false;
  errorMessage = '';

  // The secure token returned by FastAPI.
  qrPayload = '';

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));

      if (!Number.isInteger(id) || id <= 0) {
        this.errorMessage = 'Invalid reservation ID.';
        return;
      }

      this.loadReservation(id);
    });
  }

  loadReservation(id: number): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.reservation = null;
    this.qrPayload = '';

    this.reservationService.getReservationFromApi(id).subscribe({
      next: (reservation) => {
        this.reservation = reservation;

        if (reservation.status === 'CONFIRMED') {
          this.loadQrCode(id);
        } else {
          this.isLoading = false;
          this.cdr.markForCheck();
        }
      },

      error: (error) => {
        this.isLoading = false;
        this.qrPayload = '';

        if (error.status === 0) {
          this.errorMessage =
            'Cannot connect to the server. Please try again.';

        } else if (error.status === 401) {
          this.errorMessage =
            'Your session has expired. Please log in again.';

        } else if (error.status === 403 || error.status === 404) {
          this.errorMessage =
            'Reservation not found or unavailable.';

        } else {
          this.errorMessage =
            'Unable to load reservation details.';
        }

        this.cdr.markForCheck();
      }
    });
  }

  loadQrCode(id: number): void {
    this.reservationService.getReservationQr(id).subscribe({
      next: (response) => {
        this.qrPayload = response.qr_payload;
        this.isLoading = false;
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isLoading = false;
        this.qrPayload = '';

        if (error.status === 0) {
          this.errorMessage =
            'Cannot connect to the server. Please try again.';

        } else if (error.status === 401) {
          this.errorMessage =
            'Your session has expired. Please log in again.';

        } else if (error.status === 403 || error.status === 404) {
          this.errorMessage =
            'QR code is not available for this reservation.';

        } else if (error.status === 409) {
          this.errorMessage =
            'QR code is not available for the current reservation status.';

        } else {
          this.errorMessage =
            'Unable to load the QR code.';
        }

        this.cdr.markForCheck();
      }
    });
  }
}
