import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ResourceService } from '../../core/services/resource';
import { Resource } from '../../models/resource.model';
import { Auth } from '../../core/services/auth';
import { StudentNavbar } from '../../shared/student-navbar/student-navbar';
import { Footer } from '../../shared/footer/footer';
import { getResourceImage } from '../../core/utils/resource-image.utils';

@Component({
  selector: 'app-resource-dashboard',
  imports: [RouterLink, StudentNavbar, Footer],
  templateUrl: './resource-dashboard.html',
  styleUrl: './resource-dashboard.css'
})
export class ResourceDashboard implements OnInit {

  // Indicates whether resources are currently loading.
  isLoading = false;

  // Stores a resource loading error.
  // Empty means no error.
  errorMessage = '';

  private resourceService = inject(ResourceService);

  private cdr = inject(ChangeDetectorRef);

  // Resources loaded from FastAPI.
  resources: Resource[] = [];

  // Load resources when the dashboard opens.
  ngOnInit(): void {
    this.loadResources();
  }

  // Retrieve real resources from FastAPI.
  loadResources(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.resourceService.getAllResourcesFromApi().subscribe({

      next: (response) => {

        // Convert backend resources to our frontend model.
        this.resources = response.map(resource => ({
          id: resource.id,
          name: resource.name,
          type:
            resource.type === 'STUDY_ROOM' ? 'Study Room' :
              resource.type === 'LAB' ? 'Laboratory' :
                resource.type === 'MEETING_ROOM' ? 'Meeting Room' :
                  resource.type === 'EQUIPMENT' ? 'Equipment' :
                    resource.type,
          location: resource.location ?? '',
          capacity: resource.capacity ?? 0,

          // Descriptions are provided by the detail endpoint.
          description: ''
        }));

        this.isLoading = false;
        this.currentPage = 1;

        // Notify Angular that the API data is ready.
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isLoading = false;
        this.resources = [];

        if (error.status === 0) {
          this.errorMessage =
            'Cannot connect to the server. Please try again.';
        } else if (error.status === 401) {
          this.errorMessage =
            'Your session has expired. Please log in again.';
        } else {
          this.errorMessage =
            'Unable to load campus resources. Please try again.';
        }
        // Update the UI when the API request fails.
        this.cdr.markForCheck();
      }

    });
  }

  private auth = inject(Auth);
  private router = inject(Router);

  // Tracks the logout request.
  isLoggingOut = false;

  // Displays an error if logout fails.
  logoutError = '';

  logout(): void {
    if (this.isLoggingOut) {
      return;
    }

    this.isLoggingOut = true;
    this.logoutError = '';

    this.auth.logout().subscribe({
      next: () => {
        this.isLoggingOut = false;

        // FastAPI has invalidated the session.
        // Return the user to the login page.
        this.router.navigate(['/login']);
      },

      error: () => {
        this.isLoggingOut = false;
        this.logoutError =
          'Unable to log out. Please try again.';
      }
    });
  }
  
  // Use the shared resource image utility.
  readonly getResourceImage = getResourceImage;

  selectedCategory = 'All';

  // Pagination settings
  readonly pageSize = 9;
  currentPage = 1;

  // Change category and return to the first page.
  selectCategory(category: string): void {
    this.selectedCategory = category;
    this.currentPage = 1;
  }

  // Filter resources by selected category.
  get filteredResources(): Resource[] {
    if (this.selectedCategory === 'All') {
      return this.resources;
    }

    return this.resources.filter(
      resource => resource.type === this.selectedCategory
    );
  }

  // Total number of pages.
  get totalPages(): number {
    return Math.ceil(this.filteredResources.length / this.pageSize);
  }

  // Resources displayed on the current page.
  get paginatedResources(): Resource[] {
    const start = (this.currentPage - 1) * this.pageSize;

    return this.filteredResources.slice(
      start,
      start + this.pageSize
    );
  }

  // Page numbers.
  get pageNumbers(): number[] {
    return Array.from(
      { length: this.totalPages },
      (_, index) => index + 1
    );
  }

  // Change the current page.
  changePage(page: number): void {
    if (page < 1 || page > this.totalPages) {
      return;
    }

    this.currentPage = page;
  }

}
