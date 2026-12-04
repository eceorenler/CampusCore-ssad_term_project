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

## Iteration 3 – Implemented Features

### Staff QR Check-in

- Two-step QR check-in workflow
- Reservation preview before check-in confirmation
- Physical identity verification instruction
- Reservation holder name and booking time display
- Check-in confirmation using a backend-issued confirmation token
- Preview cancellation without changing the reservation
- Error handling for expired and invalid confirmation tokens
- Duplicate request prevention during preview and confirmation
- Sensitive preview data cleanup
- Camera preview mirroring correction
- Responsive identity verification interface with light and dark theme support

The existing student, staff and admin screens are preserved.

## Final Frontend Improvements

### Resource Images

- Category-based images for Study Rooms, Laboratories, Meeting Rooms and Equipment
- Consistent resource images on the Resource Dashboard, Resource Details and Reservation Confirmation screens
- Shared image utility for consistent category mapping
- Responsive image display with light and dark theme support
- Project Manager-approved image assets stored in the frontend public directory

### Reservation Information Improvements

- Integration of resource name and location fields returned by the backend
- Resource name and location displayed in My Reservations
- Resource name and location displayed instead of Resource ID on the Reservation QR Code screen
- Resource information displayed on the Reservation Confirmation screen
- Updated resource information in Admin Reservation Records
- Resource names preserved in reservation history after resource deactivation
- Fallback messages for missing resource information
- Removal of the unnecessary resource list request from My Reservations

These improvements address GitHub issues #11 and #12 using the backend changes introduced in Pull Request #17.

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

Iteration 2 was developed and manually tested against the backend implementation based on Backend Technical Specification v1.3, including the approved Admin User Management API extension.

Iteration 3 integrates the two-step QR check-in workflow introduced in Backend Technical Specification v1.4.

- Frontend base commit: `a2dd904`
- Backend integration commit: `053f757`
- Backend v1.4 changes: Pull Request #9
- Two-step QR check-in: Pull Request #10
- API base path: `/api/v1`

The two-step check-in workflow uses:

- `POST /api/v1/check-ins/preview`
- `POST /api/v1/check-ins/verify`

The confirmation request requires the confirmation token returned by the preview endpoint.

Iteration 3 requires the updated backend. The frontend and backend changes must be coordinated before merging to avoid API compatibility issues.

### Final Reservation API Integration

The final frontend improvements use the additional reservation response fields introduced in Pull Request #17:

- `resource_name`
- `resource_location`

These fields are returned by:

- `POST /api/v1/reservations`
- `GET /api/v1/reservations`
- `GET /api/v1/reservations/{id}`
- `GET /api/v1/admin/reservations`

The frontend uses these fields directly to display resource information, including reservations associated with deactivated resources.

The final reservation information improvements require the backend changes from Pull Request #17.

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
- Physical identity comparison before check-in confirmation
- Temporary confirmation token handling in component memory
- Sensitive preview data cleanup after confirmation, cancellation or API errors
- No persistent storage of QR confirmation tokens
- Limited personal information displayed during reservation preview
- Backend-controlled confirmation token expiry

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

### Iteration 3 Build and Integration Results

Frontend verification was performed on 2 December 2026.

| Verification | Result |
| --- | --- |
| TypeScript compilation | Passed |
| Angular production build | Passed |
| Git diff whitespace validation | Passed |
| Backend application startup | Passed |
| Backend health endpoint | Passed |
| Camera preview orientation | Corrected |

The final production build completed in 5.838 seconds.

Backend integration was prepared using a separate local Git worktree without merging backend changes into the frontend development branch.

Detailed functional, security and regression testing is handled by the team's QA/Test Engineer.

### Final Frontend Build Results

Frontend compilation and build checks were performed on 4 December 2026.

| Verification | Result |
| --- | --- |
| TypeScript compilation | Passed |
| Angular production build | Passed |
| Git diff whitespace validation | Passed |

Final production build:

- Build duration: 3.705 seconds
- Initial bundle size: 291.12 kB
- Estimated initial transfer size: 79.65 kB

These results confirm successful frontend compilation and build generation. Backend-connected verification and formal QA testing are separate from these checks.

## Dependency Security

The previously reported critical `cross-spawn` vulnerability was addressed through dependency updates.

Verified versions:

- Angular CLI: 21.2.31
- cross-spawn: 7.1.2

The production dependency audit reported no vulnerabilities. The earlier full dependency audit reported 10 moderate development dependency vulnerabilities.

A forced major Angular upgrade was avoided to reduce compatibility risk before the project deadline.

## Known Limitations

- The two-step QR check-in workflow requires the updated v1.4 backend.
- Confirmation token validity and expiry are enforced by the backend.
- Physical identity comparison must be performed by the staff member before confirming a check-in.
- Camera-based QR scanning requires browser camera permission.
- Backend-specific v1.4 business rules are handled by the backend implementation.
- Formal QA and acceptance testing are handled separately by the QA/Test Engineer.
- Self-registration is outside the project scope.
- The application is intended for a local academic demonstration using synthetic data, not a production deployment.
- The final reservation information improvements require the backend changes introduced in Pull Request #17.
- Resource category images are illustrative. Reservation history and QR responses do not currently include the resource category required for image selection.

Admin User Management remains part of Iteration 2, as approved by the Project Manager and System Architect.

## Notes

- FastAPI and PostgreSQL must be running for authenticated application features.
- Follow the Backend README for the available local and Docker-based startup options.
- Local environment files, dependencies, temporary backup files and generated build output are excluded from Git.
- The frontend requires the updated backend for the two-step QR check-in workflow.
- Frontend and backend pull requests must be coordinated before merging.
- Formal QA testing and final acceptance follow the agreed team process.
