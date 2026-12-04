import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StudentNavbar } from '../../shared/student-navbar/student-navbar';
import { CreateReservationResponse } from '../../core/services/reservation';
import { Footer } from '../../shared/footer/footer';
import { getResourceImage } from '../../core/utils/resource-image.utils';

@Component({
  selector: 'app-reservation-confirmation',
  imports: [RouterLink, StudentNavbar, Footer],
  templateUrl: './reservation-confirmation.html',
  styleUrl: './reservation-confirmation.css'
})
export class ReservationConfirmation {

  reservationConfirmed = false;

  reservationId: number | null = null;
  resourceName = '';
  resourceLocation = '';
  resourceImage: string | null = null;
  reservationDate = '';
  reservationTime = '';

  constructor() {
    // Read the data passed after successful reservation creation.
    const state = history.state as {
      reservation?: CreateReservationResponse;
      resourceName?: string;
      resourceType?: string;
    };

    if (state.reservation?.status === 'CONFIRMED') {
      const reservation = state.reservation;

      this.reservationConfirmed = true;
      this.reservationId = reservation.id;

      this.resourceName =
        reservation.resource_name?.trim() ||
        state.resourceName ||
        'Inactive resource';

      this.resourceLocation =
        reservation.resource_location?.trim() ||
        'Location unavailable';
      this.resourceImage = getResourceImage(state.resourceType ?? '');

      // Display times in the campus timezone.
      const start = new Date(reservation.start_time);
      const end = new Date(reservation.end_time);

      const dateFormatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Istanbul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });

      const timeFormatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Istanbul',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      });

      this.reservationDate = dateFormatter.format(start);
      this.reservationTime =
        `${timeFormatter.format(start)} – ${timeFormatter.format(end)}`;
    }
  }
}
