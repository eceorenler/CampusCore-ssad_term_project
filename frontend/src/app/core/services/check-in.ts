import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface VerifyCheckInRequest {
  qr_token: string;
  resource_id: number;
}

export interface VerifyCheckInResponse {
  reservation_id: number;
  status: string;
  checked_in_at: string;
  holder_name: string;
}

@Injectable({
  providedIn: 'root'
})
export class CheckInService {

  private http = inject(HttpClient);

  private apiUrl = '/api/v1/check-ins';

  // Verify a reservation using the secure QR token.
  verifyCheckIn(
    data: VerifyCheckInRequest
  ): Observable<VerifyCheckInResponse> {
    return this.http.post<VerifyCheckInResponse>(
      `${this.apiUrl}/verify`,
      data,
      { withCredentials: true }
    );
  }
}
