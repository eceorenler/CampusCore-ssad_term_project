import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly storageKey = 'campuscore-theme';

  readonly theme = signal<Theme>('light');

  constructor() {
    const savedTheme = localStorage.getItem(this.storageKey);

    this.setTheme(savedTheme === 'dark' ? 'dark' : 'light');
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  setTheme(theme: Theme): void {
    this.theme.set(theme);

    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(this.storageKey, theme);
  }
}
