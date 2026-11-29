import { inject } from '@angular/core';
import {
    HttpInterceptorFn,
    HttpErrorResponse
} from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from '../services/auth';

export const authErrorInterceptor: HttpInterceptorFn = (req, next) => {

    // Handle only CampusCore API requests.
    if (!req.url.startsWith('/api/')) {
        return next(req);
    }

    const auth = inject(Auth);
    const router = inject(Router);

    return next(req).pipe(
        catchError((error: HttpErrorResponse) => {

            // Keep invalid login errors handled by the login page.
            const isLoginRequest =
                req.url === '/api/v1/auth/login';

            if (error.status === 401 && !isLoginRequest) {

                const hadSession = auth.user() !== null;

                // Clear local authentication information.
                auth.clearSession();

                // Redirect users whose session has expired.
                if (hadSession && router.url !== '/login') {
                    void router.navigate(['/login']);
                }
            }

            // Preserve the original error for existing error handlers.
            return throwError(() => error);
        })
    );
};
