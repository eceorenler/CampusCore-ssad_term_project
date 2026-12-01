import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Auth, UserRole } from './services/auth';

export const guestGuard: CanActivateFn = () => {

    const auth = inject(Auth);
    const router = inject(Router);

    // Redirect authenticated users to their dashboard.
    const redirectByRole = (role: UserRole) => {

        if (role === 'ADMIN') {
            return router.createUrlTree(['/admin']);
        }

        if (role === 'STAFF') {
            return router.createUrlTree(['/staff/check-in']);
        }

        return router.createUrlTree(['/resources']);
    };

    // Check the user already stored in Angular.
    const user = auth.user();

    if (user) {
        return redirectByRole(user.role);
    }

    // Check whether the browser has an existing session.
    return auth.getCurrentUser().pipe(

        map(response => redirectByRole(response.role)),

        catchError(() => {
            // No active session: allow access to Login.
            // A temporary server error is also handled here.
            return of(true);
        })

    );

};
