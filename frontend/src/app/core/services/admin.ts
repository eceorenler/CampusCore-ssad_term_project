import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResourceDetail } from '../../models/resource.model';

export interface AdminUsageResponse {
  total_reservations: number;
  checked_in: number;
  cancelled: number;
  no_show: number;
  total_resources: number;
}

export interface ResourceDeactivatedResponse {
  id: number;
  is_active: boolean;
}

export interface CreateResourceRequest {
  name: string;
  type: string;
  location: string | null;
  capacity: number | null;
  description: string | null;
  opens_at: string;
  closes_at: string;
}

export type UpdateResourceRequest =
  Partial<CreateResourceRequest>;

export interface MaintenanceClosure {
  id: number;
  starts_at: string;
  ends_at: string;
  reason: string | null;
}

export interface MaintenanceClosureListResponse {
  items: MaintenanceClosure[];
}

export interface CreateMaintenanceClosureRequest {
  starts_at: string;
  ends_at: string;
  reason: string | null;
}

export interface CreateMaintenanceClosureResponse {
  id: number;
  resource_id: number;
  cancelled_reservation_ids: number[];
  requires_manual_review_ids: number[];
}

export interface AdminReservationItem {
  id: number;
  user_id: number;
  resource_id: number;
  resource_name: string;
  resource_location: string | null;
  status: string;
  start_time: string;
  end_time: string;
  cancellation_reason: string | null;
}

export interface AdminReservationListResponse {
  items: AdminReservationItem[];
  page: number;
  page_size: number;
  total: number;
}

// Supported user roles.
export type UserRole = 'STUDENT' | 'STAFF' | 'ADMIN';

// User information returned by FastAPI.
export interface AdminUserItem {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

// Paginated user list.
export interface AdminUserListResponse {
  items: AdminUserItem[];
  page: number;
  page_size: number;
  total: number;
}

// Request for changing a user's role.
export interface RoleChangeRequest {
  role: UserRole;
}

// Response after a successful role change.
export interface RoleChangedResponse {
  id: number;
  role: UserRole;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {

  private http = inject(HttpClient);
  private apiUrl = '/api/v1/admin';

  // Fetch real dashboard statistics from FastAPI.
  getUsage(): Observable<AdminUsageResponse> {
    return this.http.get<AdminUsageResponse>(
      `${this.apiUrl}/usage`,
      {
        withCredentials: true
      }
    );
  }

  // Deactivate a campus resource through FastAPI.
  deactivateResource(
    resourceId: number
  ): Observable<ResourceDeactivatedResponse> {
    return this.http.post<ResourceDeactivatedResponse>(
      `${this.apiUrl}/resources/${resourceId}/deactivate`,
      {},
      { withCredentials: true }
    );
  }

  // Create a new campus resource.
  createResource(
    data: CreateResourceRequest
  ): Observable<ApiResourceDetail> {
    return this.http.post<ApiResourceDetail>(
      `${this.apiUrl}/resources`,
      data,
      { withCredentials: true }
    );
  }

  // Update an existing campus resource.
  updateResource(
    resourceId: number,
    data: UpdateResourceRequest
  ): Observable<ApiResourceDetail> {
    return this.http.patch<ApiResourceDetail>(
      `${this.apiUrl}/resources/${resourceId}`,
      data,
      { withCredentials: true }
    );
  }

  // Retrieve maintenance closures for a specific resource.
  getResourceClosures(
    resourceId: number
  ): Observable<MaintenanceClosureListResponse> {
    return this.http.get<MaintenanceClosureListResponse>(
      `${this.apiUrl}/resources/${resourceId}/unavailability`,
      {
        withCredentials: true
      }
    );
  }

  // Schedule maintenance for a specific resource.
  createMaintenanceClosure(
    resourceId: number,
    data: CreateMaintenanceClosureRequest
  ): Observable<CreateMaintenanceClosureResponse> {
    return this.http.post<CreateMaintenanceClosureResponse>(
      `${this.apiUrl}/resources/${resourceId}/unavailability`,
      data,
      { withCredentials: true }
    );
  }

  // Retrieve real reservation records for administrators.
  getAdminReservations(
    page: number = 1,
    pageSize: number = 20,
    status?: string,
    resourceId?: number,
    startFrom?: string,
    startTo?: string
  ): Observable<AdminReservationListResponse> {

    const params: Record<string, string> = {
      page: String(page),
      page_size: String(pageSize)
    };

    if (status && status !== 'ALL') {
      params['status'] = status;
    }

    if (resourceId !== undefined) {
      params['resource_id'] = String(resourceId);
    }

    if (startFrom) {
      params['start_from'] = startFrom;
    }

    if (startTo) {
      params['start_to'] = startTo;
    }

    return this.http.get<AdminReservationListResponse>(
      `${this.apiUrl}/reservations`,
      {
        withCredentials: true,
        params
      }
    );
  }

  // Retrieve registered users with optional filters.
  getUsers(
    page: number = 1,
    pageSize: number = 20,
    search: string = '',
    role: UserRole | 'ALL' = 'ALL'
  ): Observable<AdminUserListResponse> {

    const params: Record<string, string> = {
      page: String(page),
      page_size: String(pageSize)
    };

    if (search.trim()) {
      params['search'] = search.trim();
    }

    if (role !== 'ALL') {
      params['role'] = role;
    }

    return this.http.get<AdminUserListResponse>(
      `${this.apiUrl}/users`,
      {
        withCredentials: true,
        params
      }
    );
  }

  // Update the selected user's role.
  changeUserRole(
    userId: number,
    role: UserRole
  ): Observable<RoleChangedResponse> {

    const data: RoleChangeRequest = { role };

    return this.http.patch<RoleChangedResponse>(
      `${this.apiUrl}/users/${userId}/role`,
      data,
      { withCredentials: true }
    );
  }

}
