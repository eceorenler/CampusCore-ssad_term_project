import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/services/auth';
import {
  AdminService,
  AdminUsageResponse
} from '../../core/services/admin';
import { AdminNavbar } from '../../shared/admin-navbar/admin-navbar';
import { Footer } from '../../shared/footer/footer';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, AdminNavbar, Footer],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css'
})
export class AdminDashboard implements OnInit {

  private auth = inject(Auth);
  private router = inject(Router);
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  // Real statistics returned by FastAPI.
  usage: AdminUsageResponse | null = null;

  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadUsage();
  }

  loadUsage(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.adminService.getUsage().subscribe({
      next: (response) => {
        this.usage = response;
        this.isLoading = false;
        this.cdr.markForCheck();
      },

      error: (error) => {
        this.usage = null;
        this.isLoading = false;

        this.errorMessage =
          error.status === 401
            ? 'Your session has expired. Please log in again.'
            : error.status === 403
              ? 'You do not have permission to view these statistics.'
              : 'Unable to load dashboard statistics. Please try again.';

        this.cdr.markForCheck();
      }
    });
  }

  isLoggingOut = false;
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
        this.router.navigate(['/login']);
      },

      error: () => {
        this.isLoggingOut = false;
        this.logoutError =
          'Unable to log out. Please try again.';
        this.cdr.markForCheck();
      }
    });
  }
}
