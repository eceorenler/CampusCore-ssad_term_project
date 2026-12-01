import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { guestGuard } from './core/guest.guard';

export const routes: Routes = [
    {
        path: 'login',
        loadComponent: () =>
            import('./pages/login/login').then(m => m.Login),
        canActivate: [guestGuard]
    },

    // Public Privacy Notice page
    {
        path: 'privacy',
        loadComponent: () =>
            import('./pages/privacy/privacy')
                .then(m => m.Privacy)
    },

    // Student routes
    {
        path: 'resources',
        loadComponent: () =>
            import('./pages/resource-dashboard/resource-dashboard')
                .then(m => m.ResourceDashboard),
        canActivate: [authGuard],
        data: { roles: ['STUDENT', 'STAFF'] }
    },
    {
        path: 'resources/:id',
        loadComponent: () =>
            import('./pages/resource-details/resource-details')
                .then(m => m.ResourceDetails),
        canActivate: [authGuard],
        data: { roles: ['STUDENT', 'STAFF'] }
    },
    {
        path: 'my-reservations',
        loadComponent: () =>
            import('./pages/my-reservations/my-reservations')
                .then(m => m.MyReservations),
        canActivate: [authGuard],
        data: { roles: ['STUDENT', 'STAFF'] }
    },
    {
        path: 'my-reservations/:id/qr',
        loadComponent: () =>
            import('./pages/reservation-qr/reservation-qr')
                .then(m => m.ReservationQr),
        canActivate: [authGuard],
        data: { roles: ['STUDENT', 'STAFF'] }
    },
    {
        path: 'reservation-confirmation',
        loadComponent: () =>
            import('./pages/reservation-confirmation/reservation-confirmation')
                .then(m => m.ReservationConfirmation),
        canActivate: [authGuard],
        data: { roles: ['STUDENT', 'STAFF'] }
    },

    // Staff routes
    {
        path: 'staff/check-in',
        loadComponent: () =>
            import('./pages/staff-check-in/staff-check-in')
                .then(m => m.StaffCheckIn),
        canActivate: [authGuard],
        data: { roles: ['STAFF'] }
    },

    // Admin routes
    {
        path: 'admin',
        loadComponent: () =>
            import('./pages/admin-dashboard/admin-dashboard')
                .then(m => m.AdminDashboard),
        canActivate: [authGuard],
        data: { roles: ['ADMIN'] }
    },
    {
        path: 'admin/resources',
        loadComponent: () =>
            import('./pages/admin-resources/admin-resources')
                .then(m => m.AdminResources),
        canActivate: [authGuard],
        data: { roles: ['ADMIN'] }
    },
    {
        path: 'admin/resources/new',
        loadComponent: () =>
            import('./pages/admin-resource-form/admin-resource-form')
                .then(m => m.AdminResourceForm),
        canActivate: [authGuard],
        data: { roles: ['ADMIN'] }
    },
    {
        path: 'admin/resources/:id/edit',
        loadComponent: () =>
            import('./pages/admin-resource-form/admin-resource-form')
                .then(m => m.AdminResourceForm),
        canActivate: [authGuard],
        data: { roles: ['ADMIN'] }
    },
    {
        path: 'admin/maintenance',
        loadComponent: () =>
            import('./pages/admin-maintenance/admin-maintenance')
                .then(m => m.AdminMaintenance),
        canActivate: [authGuard],
        data: { roles: ['ADMIN'] }
    },
    {
        path: 'admin/maintenance/new',
        loadComponent: () =>
            import('./pages/admin-closure-form/admin-closure-form')
                .then(m => m.AdminClosureForm),
        canActivate: [authGuard],
        data: { roles: ['ADMIN'] }
    },
    {
        path: 'admin/reservations',
        loadComponent: () =>
            import('./pages/admin-reservations/admin-reservations')
                .then(m => m.AdminReservations),
        canActivate: [authGuard],
        data: { roles: ['ADMIN'] }
    },

    {
        path: 'admin/users',
        loadComponent: () =>
            import('./pages/admin-users/admin-users')
                .then(m => m.AdminUsers),
        canActivate: [authGuard],
        data: { roles: ['ADMIN'] }
    },

    {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
    },
    {
        path: '**',
        redirectTo: 'login'
    }
];
