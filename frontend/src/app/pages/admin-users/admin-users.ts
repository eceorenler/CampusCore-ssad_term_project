import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef,
  ElementRef,
  ViewChild
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  AdminService,
  AdminUserItem,
  UserRole
} from '../../core/services/admin';
import { Auth } from '../../core/services/auth';
import { AdminNavbar } from '../../shared/admin-navbar/admin-navbar';
import { Footer } from '../../shared/footer/footer';

@Component({
  selector: 'app-admin-users',
  imports: [
    RouterLink,
    FormsModule,
    AdminNavbar,
    Footer
  ],
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.css'
})
export class AdminUsers implements OnInit {

  private adminService = inject(AdminService);
  private auth = inject(Auth);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('roleDialog')
  roleDialog!: ElementRef<HTMLDialogElement>;

  // Users returned by FastAPI.
  users: AdminUserItem[] = [];

  isLoading = false;
  errorMessage = '';

  // User list filters.
  searchTerm = '';
  selectedRole: UserRole | 'ALL' = 'ALL';

  private appliedSearch = '';
  private appliedRole: UserRole | 'ALL' = 'ALL';

  // Pagination.
  currentPage = 1;
  readonly pageSize = 20;
  totalUsers = 0;

  // Role change state.
  selectedUser: AdminUserItem | null = null;
  newRole: UserRole = 'STUDENT';

  isUpdatingRole = false;
  roleChangeMessage = '';
  roleChangeError = '';

  readonly roles: UserRole[] = [
    'STUDENT',
    'STAFF',
    'ADMIN'
  ];

  ngOnInit(): void {
    this.loadUsers();
  }

  // Retrieve real users from FastAPI.
  loadUsers(): void {

    if (this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.adminService.getUsers(
      this.currentPage,
      this.pageSize,
      this.appliedSearch,
      this.appliedRole
    ).subscribe({

      next: (response) => {
        this.users = response.items;
        this.totalUsers = response.total;
        this.currentPage = response.page;
        this.isLoading = false;

        // Return to a valid page if filtering removed the last item.
        if (
          this.users.length === 0 &&
          this.currentPage > 1
        ) {
          this.currentPage = Math.max(1, this.totalPages);
          this.loadUsers();
          return;
        }

        this.cdr.markForCheck();
      },

      error: (error) => {
        this.isLoading = false;
        this.users = [];
        this.totalUsers = 0;

        if (error.status === 0) {
          this.errorMessage =
            'Cannot connect to the server. Please try again.';

        } else if (error.status === 401) {
          this.errorMessage =
            'Your session has expired. Please log in again.';

        } else if (error.status === 403) {
          this.errorMessage =
            'You do not have permission to view users.';

        } else {
          this.errorMessage =
            'Unable to load users. Please try again.';
        }

        this.cdr.markForCheck();
      }
    });
  }

  // Apply the selected filters.
  applyFilters(): void {

    if (this.isLoading || this.isUpdatingRole) {
      return;
    }

    this.appliedSearch = this.searchTerm.trim();
    this.appliedRole = this.selectedRole;

    this.currentPage = 1;
    this.roleChangeMessage = '';

    this.loadUsers();
  }

  // Restore the complete user list.
  resetFilters(): void {
    this.searchTerm = '';
    this.selectedRole = 'ALL';
    this.applyFilters();
  }

  get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.totalUsers / this.pageSize)
    );
  }

  changePage(page: number): void {

    if (
      page < 1 ||
      page > this.totalPages ||
      this.isLoading ||
      this.isUpdatingRole
    ) {
      return;
    }

    this.currentPage = page;
    this.loadUsers();
  }

  // Convert API roles into readable labels.
  getRoleLabel(role: string): string {
    switch (role) {
      case 'STUDENT':
        return 'Student';
      case 'STAFF':
        return 'Staff';
      case 'ADMIN':
        return 'Administrator';
      default:
        return role;
    }
  }

  // Identify the currently logged-in administrator.
  isCurrentUser(user: AdminUserItem): boolean {
    return this.auth.user()?.id === user.id;
  }

  // Open the role change confirmation dialog.
  openRoleDialog(user: AdminUserItem): void {

    if (this.isUpdatingRole || this.isLoading) {
      return;
    }

    this.selectedUser = user;
    this.newRole = user.role;
    this.roleChangeMessage = '';
    this.roleChangeError = '';

    this.roleDialog.nativeElement.showModal();
  }

  // Close the confirmation dialog.
  closeRoleDialog(): void {

    if (this.isUpdatingRole) {
      return;
    }

    this.roleDialog.nativeElement.close();
    this.selectedUser = null;
    this.roleChangeError = '';
  }

  // Prevent closing the dialog during an API request.
  onDialogCancel(event: Event): void {
    event.preventDefault();
    this.closeRoleDialog();
  }

  // Update the role only after administrator confirmation.
  confirmRoleChange(): void {

    if (
      !this.selectedUser ||
      this.isUpdatingRole ||
      this.newRole === this.selectedUser.role ||
      !this.roles.includes(this.newRole)
    ) {
      return;
    }

    const user = this.selectedUser;
    const isSelfChange = this.isCurrentUser(user);

    this.isUpdatingRole = true;
    this.roleChangeError = '';

    this.adminService.changeUserRole(
      user.id,
      this.newRole
    ).subscribe({

      next: (response) => {

        this.isUpdatingRole = false;

        this.closeRoleDialog();

        // The backend revokes sessions after a role change.
        // If the admin changed their own role, return to Login.
        if (isSelfChange) {
          this.auth.clearSession();
          this.router.navigate(['/login']);
          return;
        }

        this.roleChangeMessage =
          `${user.full_name}'s role was changed to ` +
          `${this.getRoleLabel(response.role)} successfully.`;

        // Refresh the list using the latest backend data.
        this.loadUsers();

        this.cdr.markForCheck();
      },

      error: (error) => {

        this.isUpdatingRole = false;

        const backendCode = error.error?.error?.code;

        if (
          error.status === 409 &&
          backendCode === 'LAST_ADMIN'
        ) {
          this.roleChangeError =
            'The last active administrator cannot be demoted.';

        } else if (error.status === 401) {
          this.roleChangeError =
            'Your session has expired. Please log in again.';

        } else if (backendCode === 'CSRF_FAILED') {
          this.roleChangeError =
            'Security verification failed. Please refresh the page and try again.';

        } else if (error.status === 403) {
          this.roleChangeError =
            'You are not authorized to change this role.';

        } else if (error.status === 404) {
          this.roleChangeError =
            'The selected user was not found.';

        } else if (error.status === 0) {
          this.roleChangeError =
            'Cannot connect to the server. Please try again.';

        } else {
          this.roleChangeError =
            'Unable to update the user role. Please try again.';
        }

        this.cdr.markForCheck();
      }
    });
  }
}
