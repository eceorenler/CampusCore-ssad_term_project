import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminNavbar } from '../../shared/admin-navbar/admin-navbar';
import { forkJoin, shareReplay, Subscription } from 'rxjs';
import { AdminService, AdminReservationItem } from '../../core/services/admin';
import { ResourceService } from '../../core/services/resource';
import { ApiResourceSummary } from '../../models/resource.model';
import { Footer } from '../../shared/footer/footer';
import {
  formatCampusDate,
  formatCampusTime
} from '../../core/utils/date-time.utils';

interface AdminReservationDisplay extends AdminReservationItem {
  resourceName: string;
  location: string;
  date: string;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'app-admin-reservations',
  imports: [RouterLink, FormsModule, AdminNavbar, Footer],
  templateUrl: './admin-reservations.html',
  styleUrl: './admin-reservations.css'
})

export class AdminReservations implements OnInit, OnDestroy {

  private adminService = inject(AdminService);
  private resourceService = inject(ResourceService);
  private cdr = inject(ChangeDetectorRef);

  // Fetch all resources once and reuse them across filter changes.
  private resources$ = this.resourceService
    .getAllResourcesFromApi()
    .pipe(
      shareReplay({ bufferSize: 1, refCount: false })
    );

  // Tracks the active request so older results cannot overwrite new ones.
  private reservationsSubscription?: Subscription;

  // Real reservation records from FastAPI.
  reservations: AdminReservationDisplay[] = [];

  // Resource filter options.
  resources: ApiResourceSummary[] = [];

  // Empty string means all resources.
  selectedResourceId = '';
  selectedStartDate = '';
  selectedEndDate = '';

  currentPage = 1;
  pageSize = 20;
  totalReservations = 0;

  get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.totalReservations / this.pageSize)
    );
  }

  previousPage(): void {
    if (this.isLoading || this.currentPage <= 1) {
      return;
    }

    this.currentPage--;
    this.loadReservations();
  }

  nextPage(): void {
    if (this.isLoading || this.currentPage >= this.totalPages) {
      return;
    }

    this.currentPage++;
    this.loadReservations();
  }

  ngOnInit(): void {
    this.loadReservations();
  }

  ngOnDestroy(): void {
    this.reservationsSubscription?.unsubscribe();
  }

  loadReservations(): void {
    // Cancel the previous request before loading new results.
    this.reservationsSubscription?.unsubscribe();

    this.isLoading = true;
    this.errorMessage = '';

    this.reservationsSubscription = forkJoin({
      reservations: this.adminService.getAdminReservations(
        this.currentPage,
        this.pageSize,
        this.selectedStatus,
        this.selectedResourceId
          ? Number(this.selectedResourceId)
          : undefined,
        this.selectedStartDate
          ? new Date(
            `${this.selectedStartDate}T00:00:00+03:00`
          ).toISOString()
          : undefined,
        this.selectedEndDate
          ? (() => {
            const end = new Date(
              `${this.selectedEndDate}T00:00:00+03:00`
            );

            // Exclusive upper boundary: next day at midnight.
            end.setUTCDate(end.getUTCDate() + 1);

            return end.toISOString();
          })()
          : undefined
      ),

      resources: this.resources$
    }).subscribe({
      next: ({ reservations, resources }) => {

        this.currentPage = reservations.page;
        this.totalReservations = reservations.total;
        this.resources = resources;

        this.reservations = reservations.items.map(reservation => {
          const resource = resources.find(
            item => item.id === reservation.resource_id
          );

          return {
            ...reservation,
            resourceName: resource?.name ?? 'Unknown Resource',
            location: resource?.location ?? 'Location unavailable',
            date: formatCampusDate(reservation.start_time),
            startTime: formatCampusTime(reservation.start_time),
            endTime: formatCampusTime(reservation.end_time)
          };
        });

        // Loading state for API requests.
        this.isLoading = false;
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.reservations = [];
        this.isLoading = false;

        this.errorMessage =
          error.status === 401
            ? 'Your session has expired. Please log in again.'
            : error.status === 403
              ? 'You do not have permission to view reservation records.'
              : 'Unable to load reservation records. Please try again.';

        this.cdr.markForCheck();
      }
    });
  }

  onStatusChange(): void {
    this.currentPage = 1;
    this.reservations = [];
    this.loadReservations();
  }

  onResourceChange(): void {
    this.currentPage = 1;
    this.reservations = [];
    this.loadReservations();
  }

  onDateChange(): void {
    if (
      this.selectedStartDate &&
      this.selectedEndDate &&
      this.selectedStartDate > this.selectedEndDate
    ) {
      return;
    }

    this.currentPage = 1;
    this.reservations = [];
    this.loadReservations();
  }

  selectedStatus = 'ALL';

  // Loading state for API requests.
  isLoading = false;

  // Error message displayed if reservations cannot be loaded.
  errorMessage = '';

  get filteredReservations(): AdminReservationDisplay[] {
    return this.reservations;
  }

  get visiblePages(): number[] {
    const pages = new Set<number>();

    pages.add(1);
    pages.add(this.totalPages);

    for (
      let page = Math.max(1, this.currentPage - 1);
      page <= Math.min(this.totalPages, this.currentPage + 1);
      page++
    ) {
      pages.add(page);
    }

    return [...pages].sort((a, b) => a - b);
  }

  goToPage(page: number): void {
    if (
      this.isLoading ||
      page < 1 ||
      page > this.totalPages ||
      page === this.currentPage
    ) {
      return;
    }

    this.currentPage = page;
    this.loadReservations();
  }

}
