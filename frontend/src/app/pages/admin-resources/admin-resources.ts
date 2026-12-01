import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ResourceService } from '../../core/services/resource';
import { ApiResourceSummary } from '../../models/resource.model';
import { AdminNavbar } from '../../shared/admin-navbar/admin-navbar';
import { AdminService } from '../../core/services/admin';
import { Footer } from '../../shared/footer/footer';

@Component({
  selector: 'app-admin-resources',
  imports: [RouterLink, AdminNavbar, Footer],
  templateUrl: './admin-resources.html',
  styleUrl: './admin-resources.css'
})
export class AdminResources implements OnInit {

  private resourceService = inject(ResourceService);
  private cdr = inject(ChangeDetectorRef);
  private adminService = inject(AdminService);

  // Prevent duplicate deactivation requests.
  isDeactivating = false;

  // Feedback displayed after a deactivation attempt.
  deactivationMessage = '';
  deactivationError = '';

  // Real campus resources from FastAPI.
  resources: ApiResourceSummary[] = [];

  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadResources();
  }

  loadResources(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.resourceService.getResourcesFromApi().subscribe({
      next: (response) => {
        this.resources = response.items;
        this.isLoading = false;
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.resources = [];
        this.isLoading = false;

        this.errorMessage =
          error.status === 401
            ? 'Your session has expired. Please log in again.'
            : error.status === 403
              ? 'You do not have permission to view these resources.'
              : 'Unable to load campus resources. Please try again.';

        this.cdr.markForCheck();
      }
    });
  }

  // Controls the deactivation confirmation modal.
  showDeactivateModal = false;

  // Resource selected for deactivation.
  resourceToDeactivate: ApiResourceSummary | null = null;

  // Open the modal for the selected resource.
  openDeactivateModal(resource: ApiResourceSummary): void {
    this.resourceToDeactivate = resource;
    this.showDeactivateModal = true;
  }

  // Close the modal without changing anything.
  closeDeactivateModal(): void {
    if (this.isDeactivating) {
      return;
    }
    this.showDeactivateModal = false;
    this.resourceToDeactivate = null;
    this.deactivationError = '';
  }

  confirmDeactivation(): void {
    if (!this.resourceToDeactivate || this.isDeactivating) {
      return;
    }

    const resourceId = this.resourceToDeactivate.id;

    this.isDeactivating = true;
    this.deactivationMessage = '';
    this.deactivationError = '';

    this.adminService.deactivateResource(resourceId).subscribe({
      next: (response) => {
        // Update the resource only after FastAPI confirms success.
        this.resources = this.resources.map(resource =>
          resource.id === response.id
            ? { ...resource, is_active: response.is_active }
            : resource
        );

        this.isDeactivating = false;
        this.deactivationMessage = 'Resource deactivated successfully.';
        this.closeDeactivateModal();
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isDeactivating = false;

        const backendCode = error.error?.error?.code;

        if (error.status === 0) {
          this.deactivationError =
            'Cannot connect to the server. Please try again.';

        } else if (error.status === 401) {
          this.deactivationError =
            'Your session has expired. Please log in again.';

        } else if (backendCode === 'CSRF_FAILED') {
          this.deactivationError =
            'Security verification failed. Please refresh the page and try again.';

        } else if (error.status === 403) {
          this.deactivationError =
            'You do not have permission to deactivate this resource.';

        } else if (error.status === 404) {
          this.deactivationError =
            'The selected resource was not found.';

        } else if (error.status === 409) {
          this.deactivationError =
            'The resource cannot be deactivated in its current state.';

        } else {
          this.deactivationError =
            'Unable to deactivate the resource. Please try again.';
        }

        this.cdr.markForCheck();
      }
    });
  }

}
