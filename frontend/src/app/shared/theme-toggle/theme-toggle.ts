import { Component, inject, signal } from '@angular/core';
import { ThemeService } from '../../core/services/theme';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [],
  templateUrl: './theme-toggle.html',
  styleUrl: './theme-toggle.css'
})
export class ThemeToggle {

  readonly themeService = inject(ThemeService);

  // Enable animation only after the user interacts with the switch.
  readonly animateToggle = signal(false);

  toggleTheme(): void {
    this.animateToggle.set(true);
    this.themeService.toggleTheme();
  }
}
