import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Auth } from '../../core/services/auth';
import { ThemeService } from '../../core/services/theme';
import { ThemeToggle } from '../../shared/theme-toggle/theme-toggle';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, ThemeToggle, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  private fb = inject(FormBuilder);
  private auth = inject(Auth);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  readonly themeService = inject(ThemeService);

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
  // Login form
  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  // Login feedback
  isLoading = false;
  loginError = '';

  onLogin(): void {
    this.loginError = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;

    this.auth.login(this.loginForm.getRawValue()).subscribe({
      next: (response) => {
        this.isLoading = false;

        this.cdr.markForCheck();

        // Navigate according to the authenticated user's role.
        switch (response.role) {
          case 'ADMIN':
            this.router.navigate(['/admin']);
            break;

          case 'STAFF':
            this.router.navigate(['/staff/check-in']);
            break;

          case 'STUDENT':
            this.router.navigate(['/resources']);
            break;

          default:
            this.loginError = 'Your account has an unsupported role.';
        }
      },

      error: (error: HttpErrorResponse) => {
        this.isLoading = false;

        // Display an appropriate authentication error.
        if (error.status === 0) {
          this.loginError = 'Cannot connect to the server. Please try again.';
        } else if (error.status === 401) {
          this.loginError = 'Invalid email or password.';
        } else if (error.status === 429) {
          this.loginError = 'Too many login attempts. Please try again later.';
        } else {
          this.loginError = 'Login failed. Please try again.';
        }

        this.cdr.markForCheck();
      }
    });
  }
}
