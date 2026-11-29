import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Auth } from '../services/auth';

export const csrfInterceptor: HttpInterceptorFn = (req, next) => {

    // Apply the interceptor only to CampusCore API requests.
    if (!req.url.startsWith('/api/')) {
        return next(req);
    }

    const auth = inject(Auth);

    // HTTP methods that may modify backend data.
    const protectedMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];

    const csrfToken = auth.getCsrfToken();

    // Add the CSRF token to protected requests except login.
    if (
        protectedMethods.includes(req.method) &&
        req.url !== '/api/v1/auth/login' &&
        csrfToken
    ) {
        req = req.clone({
            setHeaders: {
                'X-CSRF-Token': csrfToken
            }
        });
    }

    return next(req);
};