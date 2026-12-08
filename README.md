# CampusCore – Campus Resource Reservation and QR Check-in System

CampusCore is a web application for reserving campus resources (study rooms, laboratories, meeting rooms and equipment). Students and staff see the free time slots and reserve a resource for up to two hours. Overlapping bookings are rejected. Each confirmed reservation gets a QR code; a staff member scans it, checks the holder's ID card and confirms the check-in. A reservation that is not checked in within 15 minutes after its start becomes NO_SHOW and the time is released. Administrators manage resources, opening hours, maintenance closures and user roles, and see basic usage counts.

Term project for **SWE307 – Software Systems Analysis and Design** (İstinye University, Fall 2026, Dr. Alper Öner), Group 3.

## Team

| Member | Role |
| --- | --- |
| Ece Mina Örenler | Project Manager, integration |
| Tasnım Alıbrahım | Business Analyst |
| Orkun Bayraktar | System Architect, API contract |
| Esma Üstün | UX/UI Designer, Frontend Developer |
| Yakup Yankı Aydın | Security and Privacy |
| Sudem Naz Kızılkaplan | Backend Developer |
| Mustafa Batuhan Yeşilkaya | QA / Test Engineer |
| Eda Şahin | Finance / Value Analyst |

## Technology

- Frontend: Angular 21, TypeScript, Angular Material
- Backend: Python 3.11+, FastAPI, SQLAlchemy 2, Alembic
- Database: PostgreSQL 16
- Architecture: layered modular monolith, REST/JSON API (`/api/v1`)
- Local setup: Docker Compose

## Repository structure

```
backend/     FastAPI application, migrations, seed script, developer tests (see backend/README.md)
frontend/    Angular application (see frontend/README.md)
doc/
  architecture/   Backend Technical Specification v1.5, Security and Privacy Decision Report, UML diagrams
  test-plan.md, test-cases-*.md, test-summary-report.md   QA documents
  screenshots/    test evidence for iterations 1–3
```

## Quick start (Windows, recommended)

This way needs **no Python and no virtual environment**: the backend runs in Docker and creates its tables by itself.

Requirements:
- **Docker Desktop**, started and running
- **Node.js 20.19+, 22.12+ or 24+** (Angular 21 does not run on older Node versions; check with `node -v`)
- Free ports 5432, 8000 and 4200

Get the code with `git clone https://github.com/eceorenler/CampusCore-ssad_term_project.git`, or download the ZIP from GitHub (**Code → Download ZIP**) and extract it. Windows extracts the ZIP into two nested folders with the same name (`CampusCore-ssad_term_project-main\CampusCore-ssad_term_project-main`); open the inner one, which contains `backend` and `frontend`.

Tip: to open PowerShell in a folder, click the address bar of File Explorer in that folder, type `powershell` and press Enter.

**1. Backend (database + API)** – open PowerShell in the `backend` folder:

```powershell
copy .env.example .env

# create a QR encryption key (no Python needed) and copy the printed value
$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)

notepad .env                     # paste the value after QR_ENCRYPTION_KEY= and save

docker compose up -d --build     # PostgreSQL 16 + API; migrations run automatically
docker compose exec api python -m app.scripts.seed    # demo users and resources (once)
```

Check http://localhost:8000/api/v1/health. The API documentation is at http://localhost:8000/api/v1/docs.

**2. Frontend** – open a second PowerShell in the `frontend` folder:

```powershell
npm.cmd ci
npm.cmd start                    # http://localhost:4200
```

We write `npm.cmd` instead of `npm` because Windows PowerShell often blocks `npm` with "running scripts is disabled on this system"; `npm.cmd` works without changing any setting. If Angular asks whether to share usage data, answer `N`.

Open http://localhost:4200/login. The development server forwards API requests to the backend (`proxy.conf.json`).

Running the backend with a local Python virtual environment instead of Docker is described in [backend/README.md](backend/README.md).

### Troubleshooting

| Problem | Solution |
| --- | --- |
| The `api` container stops at once (`docker compose logs api` shows a QR_ENCRYPTION_KEY error) | `.env` is missing or `QR_ENCRYPTION_KEY` is empty. Repeat step 1, then run `docker compose up -d --build` again. |
| `port is already allocated` for 5432 or 8000 | Another PostgreSQL or API is running. Stop it, or run `docker compose down` in the old project folder. |
| `npm ci` or `npm start` fails with an engine or syntax error | Node.js is too old. Install Node.js 22 LTS and open a new terminal. |
| Login page opens but login fails | The backend is not running or the seed step was skipped. Check the health link and run the seed command. |
| `npm.ps1` or `Activate.ps1 cannot be loaded because running scripts is disabled` | Use `npm.cmd` instead of `npm`, or run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in that terminal (only for this window). For the backend, use the Docker way above. |
| `docker-compose.yml` or `package.json` not found | You are in the outer ZIP folder. Open the inner folder that contains `backend` and `frontend`. |
| `npm audit` reports vulnerabilities after `npm ci` | This does not stop the application. Do not run `npm audit fix`, because it changes the tested package versions. |

## Demo accounts

Synthetic accounts created by the seed script, for local demonstration only. Password for all: `Campus123!`

| Role | E-mail |
| --- | --- |
| Student | `student@campus.test`, `student2@campus.test` |
| Staff | `staff@campus.test`, `staff2@campus.test` |
| Administrator | `admin@campus.test` |

## Tests

- Developer tests: 68 automated tests in `backend/tests` (see [backend/README.md](backend/README.md#tests)).
- QA: test plan, test cases of three iterations and the final results in [doc/test-summary-report.md](doc/test-summary-report.md).

## Documentation

- [Backend Technical Specification v1.5](doc/architecture/CampusCore_Backend_Technical_Specification_v1.5_Final_Reviewed.pdf)
- [Security and Privacy Decision Report](doc/architecture/CampusCore_Security_Privacy_Decision_Report.pdf)
- [UML and architecture diagrams](doc/architecture/README.md)
- [Test summary report](doc/test-summary-report.md)

## Scope notes

Version 1 is a course prototype that runs locally with synthetic data. University SSO/SIS integration, payments, door locks and university-wide deployment are out of scope. Items documented but not implemented in version 1: aggregate IP login throttling, production retention migrations, an independent secret for the check-in confirmation token, fully pinned dependency versions and production hardening (see the specification, Section 12).

The resource category images in `frontend/public/images/resources/` were generated with an AI image tool for this project. They are illustrative and do not show real campus facilities.
