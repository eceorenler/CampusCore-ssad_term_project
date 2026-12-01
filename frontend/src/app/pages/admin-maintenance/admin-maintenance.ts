import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of, map } from 'rxjs';
import { ResourceService } from '../../core/services/resource';
import {
  AdminService,
  MaintenanceClosure
} from '../../core/services/admin';
import { AdminNavbar } from '../../shared/admin-navbar/admin-navbar';
import { Footer } from '../../shared/footer/footer';

interface ClosureDisplay extends MaintenanceClosure {
  resourceId: number;
  resourceName: string;
  location: string;
}

@Component({
  selector: 'app-admin-maintenance',
  imports: [RouterLink, AdminNavbar, DatePipe, Footer],
  templateUrl: './admin-maintenance.html',
  styleUrl: './admin-maintenance.css'
})
export class AdminMaintenance implements OnInit {

  private resourceService = inject(ResourceService);
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  closures: ClosureDisplay[] = [];

  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadClosures();
  }

  loadClosures(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.resourceService.getResourcesFromApi().subscribe({
      next: (response) => {
        const resources = response.items;

        if (resources.length === 0) {
          this.closures = [];
          this.isLoading = false;
          this.cdr.markForCheck();
          return;
        }

        const requests = resources.map(resource =>
          this.adminService.getResourceClosures(resource.id).pipe(
            map(result => result.items.map(closure => ({
              ...closure,
              resourceId: resource.id,
              resourceName: resource.name,
              location: resource.location ?? 'N/A'
            })))
          )
        );

        forkJoin(requests).subscribe({
          next: (results) => {
            this.closures = results.flat().sort(
              (a, b) =>
                new Date(a.starts_at).getTime() -
                new Date(b.starts_at).getTime()
            );

            this.isLoading = false;
            this.cdr.markForCheck();
          },

          error: () => {
            this.closures = [];
            this.isLoading = false;
            this.errorMessage =
              'Unable to load maintenance closures.';
            this.cdr.markForCheck();
          }
        });
      },

      error: () => {
        this.closures = [];
        this.isLoading = false;
        this.errorMessage =
          'Unable to load campus resources.';
        this.cdr.markForCheck();
      }
    });
  }
}
