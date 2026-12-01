import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ResourceService } from '../../core/services/resource';
import { AdminNavbar } from '../../shared/admin-navbar/admin-navbar';
import { Router } from '@angular/router';
import {
  AdminService,
  CreateResourceRequest
} from '../../core/services/admin';
import { Footer } from '../../shared/footer/footer';

@Component({
  selector: 'app-admin-resource-form',
  imports: [RouterLink, ReactiveFormsModule, AdminNavbar, Footer],
  templateUrl: './admin-resource-form.html',
  styleUrl: './admin-resource-form.css'
})
export class AdminResourceForm {

  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private resourceService = inject(ResourceService);
  private cdr = inject(ChangeDetectorRef);
  private adminService = inject(AdminService);
  private router = inject(Router);

  isLoadingResource = false;
  isSaving = false;

  // Indicates whether we're adding or editing a resource.
  isEditMode = false;

  // Stores the selected resource ID.
  resourceId: number | null = null;

  // Resource form fields
  resourceForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    type: ['', Validators.required],
    location: ['', [
      Validators.required,
      Validators.maxLength(100)
    ]],
    capacity: [
      '1',
      [
        Validators.required,
        Validators.pattern(/^[1-9]\d*$/)
      ]
    ],
    description: ['', Validators.maxLength(500)],
    openingTime: ['', Validators.required],
    closingTime: ['', Validators.required]
  });

  // Form validation message
  formMessage = '';

  get timeError(): string {
    const opening = this.resourceForm.controls.openingTime.value;
    const closing = this.resourceForm.controls.closingTime.value;

    if (!opening || !closing) {
      return 'Opening and closing times are required.';
    }

    if (opening >= closing) {
      return 'Closing time must be after opening time.';
    }

    return '';
  }

  onSave(): void {
    if (this.isSaving || this.isLoadingResource) {
      return;
    }

    this.formMessage = '';

    if (this.resourceForm.invalid || this.timeError) {
      this.resourceForm.markAllAsTouched();
      this.formMessage =
        'Please correct the highlighted fields before continuing.';
      return;
    }

    const data = this.resourceForm.getRawValue();

    const request: CreateResourceRequest = {
      name: data.name.trim(),
      type: data.type,
      location: data.location.trim(),
      capacity: Number(data.capacity),
      description: data.description.trim() || null,
      opens_at: `${data.openingTime}:00`,
      closes_at: `${data.closingTime}:00`
    };

    this.isSaving = true;

    const saveRequest =
      this.isEditMode && this.resourceId !== null
        ? this.adminService.updateResource(this.resourceId, request)
        : this.adminService.createResource(request);

    saveRequest.subscribe({
      next: () => {
        this.isSaving = false;

        // Return to Resource Management after saving.
        this.router.navigate(['/admin/resources']);
      },

      error: (error) => {
        this.isSaving = false;

        const backendCode = error.error?.error?.code;

        if (error.status === 0) {
          this.formMessage =
            'Cannot connect to the server. Please try again.';

        } else if (error.status === 401) {
          this.formMessage =
            'Your session has expired. Please log in again.';

        } else if (backendCode === 'CSRF_FAILED') {
          this.formMessage =
            'Security verification failed. Please refresh the page and try again.';

        } else if (error.status === 403) {
          this.formMessage =
            'You do not have permission to save this resource.';

        } else if (error.status === 404) {
          this.formMessage =
            'The selected resource was not found.';

        } else if (error.status === 400 || error.status === 422) {
          this.formMessage =
            'Invalid resource details. Please check all fields.';

        } else if (error.status === 409) {
          this.formMessage =
            'The resource could not be saved due to a conflict.';

        } else {
          this.formMessage =
            'Unable to save the resource. Please try again.';
        }

        this.cdr.markForCheck();
      }
    });
  }

  constructor() {
    this.route.paramMap.subscribe(params => {
      const idParam = params.get('id');

      this.isEditMode = idParam !== null;
      this.resourceId = null;

      if (!this.isEditMode) {
        this.resourceForm.reset();
        this.formMessage = '';
        return;
      }

      const id = Number(idParam);

      if (!Number.isInteger(id) || id <= 0) {
        this.formMessage = 'Invalid resource ID.';
        return;
      }

      this.resourceId = id;

      // Load the selected resource from FastAPI.
      this.loadResource(id);
    });
  }

  // Load real resource details in Edit mode.
  loadResource(id: number): void {
    this.isLoadingResource = true;
    this.formMessage = '';

    this.resourceService.getResourceFromApi(id).subscribe({
      next: (resource) => {
        this.resourceForm.patchValue({
          name: resource.name,
          type: resource.type,
          location: resource.location ?? '',
          capacity: String(resource.capacity ?? 1),
          description: resource.description ?? '',
          openingTime: resource.opens_at.slice(0, 5),
          closingTime: resource.closes_at.slice(0, 5)
        });

        this.isLoadingResource = false;
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isLoadingResource = false;

        this.formMessage =
          error.status === 404
            ? 'Resource not found.'
            : error.status === 401
              ? 'Your session has expired. Please log in again.'
              : 'Unable to load resource details. Please try again.';

        this.cdr.markForCheck();
      }
    });
  }
}
