import { Component, inject } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';
import { Auth } from '../../core/services/auth';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

@Component({
  selector: 'app-student-navbar',
  imports: [RouterLink, RouterLinkActive, ThemeToggle],
  templateUrl: './student-navbar.html',
  styleUrl: './student-navbar.css'
})
export class StudentNavbar {

  private auth = inject(Auth);
  private router = inject(Router);

  // Read the authenticated user's information.
  readonly currentUser = this.auth.user;

  // Display a readable role name in the navbar.
  get roleLabel(): string {
    switch (this.currentUser()?.role) {
      case 'STUDENT':
        return 'Student';
      case 'STAFF':
        return 'Staff';
      case 'ADMIN':
        return 'Administrator';
      default:
        return '';
    }
  }

  // Check whether the logged-in user is Staff.
  get isStaff(): boolean {
    return this.auth.user()?.role === 'STAFF';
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
      }
    });
  }
}
