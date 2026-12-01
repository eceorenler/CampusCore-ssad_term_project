import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Auth } from './core/services/auth';
import { ThemeService } from './core/services/theme';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {

  private auth = inject(Auth);
  private readonly themeService = inject(ThemeService);

  ngOnInit(): void {

    // Check whether the browser has an active session.
    this.auth.getCurrentUser().subscribe({

      next: () => {
        // The Auth service restores session information.
      },

      error: (error: HttpErrorResponse) => {
        if (error.status !== 401) {
          // Report unexpected authentication errors.
          console.error('Session check failed:', error.status);
        }
      }

    });

  }

}
