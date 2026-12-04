import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';

export interface CreateReservationRequest {
  resource_id: number;
  start_time: string;
  end_time: string;
}

export interface CreateReservationResponse {
  id: number;
  resource_id: number;
  resource_name: string;
  resource_location: string | null;
  start_time: string;
  end_time: string;
  status: string;
  qr_available: boolean;
}

export interface ApiReservation {
  id: number;
  resource_id: number;
  resource_name: string;
  resource_location: string | null;
  start_time: string;
  end_time: string;
  status: string;
  cancellation_reason: string | null;
}

export interface ReservationListResponse {
  items: ApiReservation[];
  page: number;
  page_size: number;
  total: number;
}

export interface CancelReservationResponse {
  id: number;
  status: string;
}

export interface ReservationDetailResponse {
  id: number;
  resource_id: number;
  resource_name: string;
  resource_location: string | null;
  user_id: number;
  status: string;
  start_time: string;
  end_time: string;
  created_at: string;
  cancellation_reason: string | null;
}

export interface ReservationQrResponse {
  reservation_id: number;
  qr_payload: string;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReservationService {

  private http = inject(HttpClient);
  private apiUrl = '/api/v1/reservations';

  // Create a real reservation through FastAPI.
  createReservation(
    data: CreateReservationRequest
  ): Observable<CreateReservationResponse> {

    return this.http.post<CreateReservationResponse>(
      this.apiUrl,
      data,
      { withCredentials: true }
    );

  }

  // Fetch paginated reservations for the authenticated user.
  getReservationsFromApi(
    page: number = 1,
    pageSize: number = 20
  ): Observable<ReservationListResponse> {
    return this.http.get<ReservationListResponse>(
      this.apiUrl,
      {
        withCredentials: true,
        params: {
          page: String(page),
          page_size: String(pageSize)
        }
      }
    );
  }

  // Fetch all reservation pages from FastAPI.
  getAllReservationsFromApi(): Observable<ApiReservation[]> {
    return this.getReservationsFromApi(1, 100).pipe(

      // Continue requesting pages until all reservations are loaded.
      expand(response => {
        const loadedCount = response.page * response.page_size;

        if (loadedCount < response.total) {
          return this.getReservationsFromApi(
            response.page + 1,
            100
          );
        }

        return EMPTY;
      }),

      // Extract reservations from each page.
      map(response => response.items),

      // Combine all reservation pages.
      reduce(
        (allReservations, pageReservations) => [
          ...allReservations,
          ...pageReservations
        ],
        [] as ApiReservation[]
      )
    );
  }

  // Cancel an existing reservation through FastAPI.
  cancelReservation(
    reservationId: number
  ): Observable<CancelReservationResponse> {
    return this.http.post<CancelReservationResponse>(
      `${this.apiUrl}/${reservationId}/cancel`,
      {},
      { withCredentials: true }
    );
  }

  // Fetch one reservation from FastAPI.
  getReservationFromApi(
    reservationId: number
  ): Observable<ReservationDetailResponse> {
    return this.http.get<ReservationDetailResponse>(
      `${this.apiUrl}/${reservationId}`,
      { withCredentials: true }
    );
  }

  // Fetch the secure QR payload for a reservation.
  getReservationQr(
    reservationId: number
  ): Observable<ReservationQrResponse> {
    return this.http.get<ReservationQrResponse>(
      `${this.apiUrl}/${reservationId}/qr`,
      { withCredentials: true }
    );
  }

}
