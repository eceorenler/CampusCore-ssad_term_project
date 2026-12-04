import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ResourceService } from '../../core/services/resource';
import { Resource } from '../../models/resource.model';
import {
  ReservationService,
  CreateReservationRequest,
  CreateReservationResponse
} from '../../core/services/reservation';
import { StudentNavbar } from '../../shared/student-navbar/student-navbar';
import { Footer } from '../../shared/footer/footer';
import {
  createCampusDateTime,
  getCampusToday
} from '../../core/utils/date-time.utils';
import { getResourceImage } from '../../core/utils/resource-image.utils';

@Component({
  selector: 'app-resource-details',
  imports: [RouterLink, ReactiveFormsModule, StudentNavbar, Footer],
  templateUrl: './resource-details.html',
  styleUrl: './resource-details.css'
})
export class ResourceDetails {

  // Controls the loading indicator during API requests.
  isLoading = false;

  // Stores errors returned while loading resource details.
  resourceLoadError = '';

  private route = inject(ActivatedRoute);
  private resourceService = inject(ResourceService);
  private cdr = inject(ChangeDetectorRef);
  private reservationService = inject(ReservationService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  // Reservation form fields
  reservationForm = this.fb.nonNullable.group({
    date: ['', Validators.required],
    startTime: ['', Validators.required],
    endTime: ['', Validators.required]
  });

  // Message displayed after form submission
  reservationError = '';

  // Availability check state.
  isCheckingAvailability = false;
  availabilityChecked = false;
  isAvailable = false;
  availabilityMessage = '';

  // Ignore outdated availability responses.
  private availabilityRequestId = 0;
  // Prevent duplicate submissions.
  isSubmitting = false;

  // Store a reservation only after FastAPI confirms it.
  createdReservation: CreateReservationResponse | null = null;

  // Clear the result when the selected date or time changes.
  private resetAvailability(): void {
    this.availabilityRequestId++;
    this.isCheckingAvailability = false;
    this.availabilityChecked = false;
    this.isAvailable = false;
    this.availabilityMessage = '';
  }

  // Convert backend reason codes into readable messages.
  private getAvailabilityMessage(reason: string | null): string {
    switch (reason) {
      case 'RESOURCE_INACTIVE':
        return 'This resource is no longer active.';

      case 'OUTSIDE_OPENING_HOURS':
        return 'The selected time is outside the resource\'s opening hours.';

      case 'RESOURCE_CLOSED':
        return 'This resource is unavailable due to a scheduled closure. Please select another time.';

      case 'RESERVATION_CONFLICT':
        return 'This time slot is already reserved. Please select another time.';

      default:
        return 'The selected time is unavailable. Please select another time.';
    }
  }

  // Check availability before creating a reservation.
  checkAvailability(): void {
    if (
      this.isCheckingAvailability ||
      this.isSubmitting ||
      this.isLoading ||
      !this.resource
    ) {
      return;
    }

    this.resetAvailability();
    this.reservationError = '';

    // Validate the reservation form first.
    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      this.availabilityMessage = 'Please complete all fields.';
      return;
    }

    const validationError = this.timeValidationError;

    if (validationError) {
      this.availabilityMessage = validationError;
      return;
    }

    const { date, startTime, endTime } =
      this.reservationForm.getRawValue();

    const requestId = this.availabilityRequestId;

    this.isCheckingAvailability = true;

    // Send the selected time to FastAPI.
    this.resourceService.checkAvailability(
      this.resource.id,
      `${date}T${startTime}:00+03:00`,
      `${date}T${endTime}:00+03:00`
    ).subscribe({

      next: (response) => {

        // Ignore the response if the selected time has changed.
        if (requestId !== this.availabilityRequestId) {
          return;
        }

        this.isCheckingAvailability = false;
        this.availabilityChecked = true;
        this.isAvailable = response.available;

        this.availabilityMessage = response.available
          ? 'The selected time is available.'
          : this.getAvailabilityMessage(response.reason);

        this.cdr.markForCheck();
      },

      error: (error) => {

        if (requestId !== this.availabilityRequestId) {
          return;
        }

        this.isCheckingAvailability = false;
        this.availabilityChecked = false;
        this.isAvailable = false;

        if (error.status === 0) {
          this.availabilityMessage =
            'Cannot connect to the server. Please try again.';

        } else if (error.status === 401) {
          this.availabilityMessage =
            'Your session has expired. Please log in again.';

        } else if (error.status === 404) {
          this.availabilityMessage =
            'Resource not found.';

        } else if (error.status === 403) {
          this.availabilityMessage =
            'You do not have permission to check resource availability.';

        } else if (error.status === 400 || error.status === 422) {
          this.availabilityMessage =
            'The selected date or time is invalid.';

        } else {
          this.availabilityMessage =
            'Unable to check availability. Please try again.';
        }

        this.cdr.markForCheck();
      }

    });
  }

  // Check the selected reservation date and time
  onReserve(): void {
    this.reservationError = '';

    // Require a successful availability check before booking.
    if (!this.availabilityChecked || !this.isAvailable) {
      this.reservationError =
        'Please check availability before making a reservation.';
      return;
    }

    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      this.reservationError = 'Please complete all fields.';
      return;
    }

    const { date, startTime, endTime } =
      this.reservationForm.getRawValue();

    const start = createCampusDateTime(date, startTime);
    const end = createCampusDateTime(date, endTime);

    const duration =
      (end.getTime() - start.getTime()) / 60000;

    if (start <= new Date()) {
      this.reservationError =
        'Reservation must start in the future.';
      return;
    }

    if (duration <= 0) {
      this.reservationError =
        'End time must be after start time.';
      return;
    }

    if (duration > 120) {
      this.reservationError =
        'Reservations cannot exceed 120 minutes.';
      return;
    }

    if (!this.resource) {
      this.reservationError = 'Resource not found.';
      return;
    }

    const validationError = this.timeValidationError;

    if (validationError) {
      this.reservationError = validationError;
      return;
    }

    // Prepare the reservation request data
    const reservationData: CreateReservationRequest = {
      resource_id: this.resource.id,
      start_time: `${date}T${startTime}:00+03:00`,
      end_time: `${date}T${endTime}:00+03:00`
    };

    // Prevent duplicate reservation requests.
    if (this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.createdReservation = null;

    // Send the reservation to FastAPI.
    this.reservationService.createReservation(reservationData).subscribe({

      next: (response) => {
        this.isSubmitting = false;
        this.createdReservation = response;
        this.reservationError = '';

        // Navigate only after FastAPI confirms the booking.
        this.router.navigate(['/reservation-confirmation'], {
          state: {
            reservation: response,
            resourceName: this.resource?.name ?? '',
            resourceType: this.resource?.type ?? ''
          }
        });
      },

      error: (error) => {
        this.isSubmitting = false;
        this.createdReservation = null;

        // Require a new availability check after a failed booking.
        this.resetAvailability();

        const backendCode = error.error?.error?.code;

        if (error.status === 0) {
          this.reservationError =
            'Cannot connect to the server. Please try again.';

        } else if (error.status === 401) {
          this.reservationError =
            'Your session has expired. Please log in again.';

        } else if (backendCode === 'CSRF_FAILED') {
          this.reservationError =
            'Security verification failed. Please refresh the page and try again.';

        } else if (error.status === 403) {
          this.reservationError =
            'You are not authorized to create this reservation.';

        } else if (error.status === 404) {
          this.reservationError =
            'This resource is no longer available.';

        } else if (error.status === 409) {
          this.reservationError =
            'This time slot is no longer available. Please check availability again.';

        } else if (error.status === 400 || error.status === 422) {
          this.reservationError =
            'The reservation details are invalid. Please check the selected date and time.';

        } else {
          this.reservationError =
            'Unable to create reservation. Please try again.';
        }

        this.cdr.markForCheck();
      }

    });

  }

  resource: Resource | undefined;

  // Use the shared resource image utility.
  readonly getResourceImage = getResourceImage;

  // Opening hours returned by FastAPI.
  opensAt = '';
  closesAt = '';

  get isPastDate(): boolean {
    const selectedDate =
      this.reservationForm.controls.date.value;

    if (!selectedDate) {
      return false;
    }

    return selectedDate < getCampusToday();
  }

  get todayDate(): string {
    return getCampusToday();
  }

  get timeValidationError(): string {
    const { date, startTime, endTime } =
      this.reservationForm.getRawValue();

    if (!date || !startTime || !endTime) {
      return '';
    }

    const start = createCampusDateTime(date, startTime);
    const end = createCampusDateTime(date, endTime);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      return 'Please enter valid dates and times.';
    }

    if (start <= new Date()) {
      return 'Reservation must start in the future.';
    }

    if (end <= start) {
      return 'End time must be after start time.';
    }

    if ((end.getTime() - start.getTime()) / 60000 > 120) {
      return 'Reservations cannot exceed 120 minutes.';
    }

    // Check the resource's opening hours.
    if (this.opensAt && this.closesAt) {
      const openingTime = this.opensAt.slice(0, 5);
      const closingTime = this.closesAt.slice(0, 5);

      if (
        startTime < openingTime ||
        endTime > closingTime
      ) {
        return `Reservations must be between ${openingTime} and ${closingTime}.`;
      }
    }

    return '';
  }

  constructor() {

    // Read the resource ID from the URL.
    this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));

      // Reset the previous resource data.
      // Reset the previous resource data.
      this.resetAvailability();
      this.resource = undefined;
      this.resourceLoadError = '';
      this.opensAt = '';
      this.closesAt = '';

      if (!Number.isInteger(id) || id <= 0) {
        this.isLoading = false;
        this.resourceLoadError = 'Invalid resource ID.';
        this.cdr.markForCheck();
        return;
      }

      // Start loading resource details from FastAPI.
      this.isLoading = true;

      this.resourceService.getResourceFromApi(id).subscribe({

        next: (response) => {

          // Convert backend data to our frontend model.
          this.resource = {
            id: response.id,
            name: response.name,
            type:
              response.type === 'STUDY_ROOM' ? 'Study Room' :
                response.type === 'LAB' ? 'Laboratory' :
                  response.type === 'MEETING_ROOM' ? 'Meeting Room' :
                    response.type === 'EQUIPMENT' ? 'Equipment' :
                      response.type,
            location: response.location ?? '',
            capacity: response.capacity ?? 0,
            description: response.description ?? ''
          };

          // Store the resource's opening hours.
          this.opensAt = response.opens_at;
          this.closesAt = response.closes_at;

          this.isLoading = false;

          // Update Angular after the API response.
          this.cdr.markForCheck();
        },

        error: (error) => {
          this.isLoading = false;
          this.resource = undefined;

          if (error.status === 404) {
            this.resourceLoadError = 'Resource not found.';
          } else if (error.status === 401) {
            this.resourceLoadError =
              'Your session has expired. Please log in again.';
          } else {
            this.resourceLoadError =
              'Unable to load resource details. Please try again.';
          }

          this.cdr.markForCheck();
        }

      });
    });

    // Clear previous feedback when a form field changes.
    this.reservationForm.valueChanges.subscribe(() => {
      this.reservationError = '';
      this.resetAvailability();
    });

  }

}
