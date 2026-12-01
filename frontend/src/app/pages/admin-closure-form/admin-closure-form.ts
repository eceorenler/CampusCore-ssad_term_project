import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ResourceService } from '../../core/services/resource';
import { AdminNavbar } from '../../shared/admin-navbar/admin-navbar';
import { ApiResourceSummary } from '../../models/resource.model';
import { Router } from '@angular/router';
import {
  AdminService,
  CreateMaintenanceClosureRequest
} from '../../core/services/admin';
import { Footer } from '../../shared/footer/footer';
import { createCampusDateTime } from '../../core/utils/date-time.utils';

@Component({
  selector: 'app-admin-closure-form',
  imports: [RouterLink, ReactiveFormsModule, AdminNavbar, Footer],
  templateUrl: './admin-closure-form.html',
  styleUrl: './admin-closure-form.css'
})

export class AdminClosureForm implements OnInit {

  private fb = inject(FormBuilder);
  private resourceService = inject(ResourceService);
  private adminService = inject(AdminService);
  private router = inject(Router);

  // Prevent duplicate scheduling requests.
  isScheduling = false;

  // Real active resources retrieved from FastAPI.
  resources: ApiResourceSummary[] = [];

  private cdr = inject(ChangeDetectorRef);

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
        // Maintenance closures can be scheduled for active resources.
        this.resources = resources.filter(
          resource => resource.is_active
        );

        this.isLoadingResources = false;
        this.cdr.markForCheck();
      },

      error: () => {
        this.resources = [];
        this.isLoadingResources = false;
        this.resourceError =
          'Unable to load campus resources. Please try again.';

        this.cdr.markForCheck();
      }
    });
  }

  // Form for scheduling maintenance closures.
  closureForm = this.fb.nonNullable.group({
    resourceId: ['', Validators.required],
    startDate: ['', Validators.required],
    startTime: ['', Validators.required],
    endDate: ['', Validators.required],
    endTime: ['', Validators.required],
    reason: ['', Validators.maxLength(255)]

  });

  // Feedback displayed to the administrator.
  formMessage = '';

  get dateTimeError(): string {

    const data = this.closureForm.getRawValue();

    // Wait until all four fields have values.
    if (
      !data.startDate ||
      !data.startTime ||
      !data.endDate ||
      !data.endTime
    ) {
      return '';
    }

    const start = createCampusDateTime(
      data.startDate,
      data.startTime
    );

    const end = createCampusDateTime(
      data.endDate,
      data.endTime
    );

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      return 'Please enter valid dates and times.';
    }

    if (start <= new Date()) {
      return 'Maintenance closures must start in the future.';
    }

    if (end <= start) {
      return 'End date and time must be after the start.';
    }

    return '';
  }

  onSchedule(): void {
    if (this.isScheduling || this.isLoadingResources) {
      return;
    }

    this.formMessage = '';

    if (this.closureForm.invalid || this.dateTimeError) {
      this.closureForm.markAllAsTouched();
      this.formMessage =
        this.dateTimeError || 'Please complete all required fields.';
      return;
    }

    const data = this.closureForm.getRawValue();
    const resourceId = Number(data.resourceId);

    // Validate the selected resource.
    if (
      !Number.isInteger(resourceId) ||
      !this.resources.some(
        resource => resource.id === resourceId && resource.is_active
      )
    ) {
      this.formMessage = 'Please select a valid active resource.';
      return;
    }

    // Convert Istanbul date and time to timezone-aware Date objects.
    const start = createCampusDateTime(
      data.startDate,
      data.startTime
    );

    const end = createCampusDateTime(
      data.endDate,
      data.endTime
    );

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start <= new Date() ||
      end <= start
    ) {
      this.formMessage = 'Please enter a valid future maintenance period.';
      return;
    }

    const request: CreateMaintenanceClosureRequest = {
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      reason: data.reason.trim() || null
    };

    this.isScheduling = true;

    this.adminService.createMaintenanceClosure(
      resourceId,
      request
    ).subscribe({
      next: (response) => {
        this.isScheduling = false;

        // Display the result before leaving this page.
        this.formMessage =
          `Closure scheduled successfully. ` +
          `${response.cancelled_reservation_ids.length} reservation(s) cancelled. ` +
          `${response.requires_manual_review_ids.length} reservation(s) require manual review.`;

        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isScheduling = false;

        this.formMessage =
          error.status === 401
            ? 'Your session has expired. Please log in again.'
            : error.status === 403
              ? 'You do not have permission to schedule closures.'
              : error.status === 409
                ? 'This maintenance closure conflicts with an existing rule.'
                : 'Unable to schedule the closure. Please check the details and try again.';

        this.cdr.markForCheck();
      }
    });
  }

}
