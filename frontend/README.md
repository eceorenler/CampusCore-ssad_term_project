# CampusCore – Frontend

Angular frontend for the CampusCore Resource Reservation and QR Check-in System, developed as part of the SWE307 term project.

The application allows students and staff to browse campus resources, create and manage reservations, and use QR codes for check-in. Administrators can manage resources, maintenance closures, reservation records and user roles.

## Technology Stack

- Angular 21
- TypeScript
- HTML and CSS
- Angular Material
- RxJS
- angularx-qrcode
- ZXing QR Scanner
- FastAPI REST API
- PostgreSQL (through the backend)

## Iteration 1 – Implemented Features

- User login with backend authentication
- Session restoration and logout
- Role-based access for Student and Staff
- Resource listing and resource details
- Resource availability checking
- Loading and error handling

## Iteration 2 – Implemented Features

### Student

- Resource browsing, category filtering and pagination
- Resource details and opening hours
- Date and time selection with validation
- Resource availability checking
- Reservation creation and confirmation
- Reservation history and status filtering
- Reservation cancellation before the start time
- QR code display for confirmed reservations

### Staff

- Resource browsing and personal reservation management
- Staff-only QR verification interface
- Camera-based QR scanning
- Manual QR token input
- Resource selection for check-in
- Check-in result and reservation holder information
- Error handling for invalid and previously used QR codes

### Admin

- Dashboard with backend usage statistics
- Resource listing, creation, editing and deactivation
- Maintenance closure scheduling and listing
- Reservation records with filtering and pagination
- User listing, search and role filtering
- User role management with confirmation
- Error handling for last-admin protection

### Shared Features

- Role-based navigation and route guards
- Light and dark themes
- Responsive page layouts
- Shared navigation bars and footer
- Public Privacy Notice page
- Loading states and user-friendly error messages
- Consistent campus date and time handling (Europe/Istanbul)

## Included Screens

| Screen | Access |
| --- | --- |
| Login | Public |
| Privacy Notice | Public |
| Resource Dashboard | Student, Staff |
| Resource Details and Reservation Form | Student, Staff |
| Reservation Confirmation | Student, Staff |
| My Reservations | Student, Staff |
| Reservation QR Code | Student, Staff |
| Staff QR Verification | Staff |
| Admin Dashboard | Admin |
| Admin Resource Management | Admin |
| Create Resource | Admin |
| Edit Resource | Admin |
| Admin Maintenance | Admin |
| Schedule Maintenance Closure | Admin |
| Admin Reservation Records | Admin |
| Admin User Management | Admin |

## Project Structure

The team repository contains:

- `backend/` – FastAPI backend
- `frontend/` – Angular frontend
- `doc/` – Project documentation and QA evidence

The frontend is organized into:

- `src/app/core/` – API services, route guards, interceptors and utilities
- `src/app/models/` – Data models
- `src/app/pages/` – Application screens
- `src/app/shared/` – Reusable UI components
- `public/` – Static assets

## Requirements

- Node.js and npm compatible with Angular 21
- Python 3.11+
- Docker or a local PostgreSQL 16 installation
- Configured backend environment and demo accounts

## How to Run

### 1. Start PostgreSQL and FastAPI

Follow the database setup, environment configuration, migrations and demo data instructions in the [Backend README](../backend/README.md).

After completing the backend setup, open a terminal in the `backend` directory, activate the Python virtual environment and run:

```bash
python -m uvicorn app.main:app --reload
```

The backend should be available at:

`http://127.0.0.1:8000`

The backend health endpoint is:

`http://127.0.0.1:8000/api/v1/health`

The backend CORS configuration should allow:

```env
CORS_ORIGINS=["http://localhost:4200"]
```

### 2. Install Frontend Dependencies

Open another terminal in the `frontend` directory:

```bash
npm ci
```

### 3. Start Angular

```bash
npm start
```

Open:

`http://localhost:4200/login`

The Angular development server uses `proxy.conf.json` to forward API requests to the local FastAPI backend.

Use the synthetic demo accounts described in the Backend README.

## Backend Compatibility

Iteration 2 was developed and manually tested against the existing backend implementation based on Backend Technical Specification v1.3, including the approved Admin User Management API extension.

- Repository base commit: `39de6cf`
- Latest backend-related commit at the time of testing: `2f5b2e4`
- API base path: `/api/v1`

The full Specification v1.4 backend changes are outside the scope of this Iteration 2 delivery.

## Real and Mock Data

The main application flows use data from the FastAPI backend and PostgreSQL database.

Backend-connected data includes:

- User authentication and profile information
- Campus resources and availability
- Reservations and reservation statuses
- QR tokens and check-in results
- Admin dashboard statistics
- Maintenance closures
- User information and roles

The application uses synthetic demo accounts and database records for academic testing. These are backend-managed demo records, not frontend mock responses.

No frontend mock dataset is intentionally used in the implemented API flows. Static assets, labels and interface options are defined locally.

## Security and Privacy

The frontend includes:

- Role-based route protection and navigation
- Session restoration and logout handling
- Credentialed API requests
- CSRF token handling through an HTTP interceptor
- Unauthorized-session error handling
- Reservation cancellation and input validation
- User-friendly API error handling
- Privacy warnings for resource descriptions and maintenance reasons
- A public Privacy Notice for the academic demo

Authorization, ownership checks and reservation rules are enforced by the backend. Frontend route guards provide an additional interface-level restriction.

## Build and Testing

To check TypeScript compilation:

```bash
npx tsc --noEmit
```

To create a production build:

```bash
npm run build
```

To check production dependencies:

```bash
npm audit --omit=dev
```

### Iteration 2 Manual Test Results

Manual frontend integration checks were completed on 1 December 2026.

| Test Category | Passed | Total |
| --- | ---: | ---: |
| Authentication and Shared UI | 8 | 8 |
| Student Functionality | 14 | 14 |
| Staff Functionality | 12 | 12 |
| Admin Functionality | 19 | 19 |
| Security and Role-Based Access | 9 | 9 |
| Final UI and Integration | 8 | 8 |
| Total | 70 | 70 |

Additional verification:

- Clean dependency installation: Passed
- TypeScript compilation: Passed
- Angular production build: Passed
- Production dependency audit: 0 reported vulnerabilities
- No unexpected browser console errors were reported during manual testing

These results represent the frontend developer's manual integration checks and do not replace the team's formal QA testing.

## Dependency Security

The previously reported critical `cross-spawn` vulnerability was addressed through dependency updates.

Verified versions:

- Angular CLI: 21.2.31
- cross-spawn: 7.1.2

The production dependency audit reported no vulnerabilities. The earlier full dependency audit reported 10 moderate development dependency vulnerabilities.

A forced major Angular upgrade was avoided to reduce compatibility risk before the project deadline.

## Known Limitations and Iteration 3 Scope

- Iteration 2 uses the existing single-step QR check-in endpoint.
- Physical identity confirmation before check-in is not yet implemented as a two-step workflow.
- QR preview, confirmation tokens and preview expiry are planned for Iteration 3, depending on backend implementation.
- Automatic cancellation of future reservations when a user is promoted to Admin belongs to the planned v1.4 backend update.
- The remaining v1.4 backend security changes are not included in this frontend delivery.
- Self-registration is outside the project scope.
- The application is intended for a local academic demonstration using synthetic data, not a production deployment.

Admin User Management remains part of Iteration 2, as approved by the Project Manager and System Architect.

## Notes

- FastAPI and PostgreSQL must be running for authenticated application features.
- Local environment files, dependencies, temporary backup files and generated build output are excluded from Git.
- The frontend should be tested together with the backend before merging into the main branch.
- Additional Iteration 3 changes will follow the agreed team scope and code freeze.
