import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// Step 1: Request a reservation preview.
export interface PreviewCheckInRequest {
  qr_token: string;
  resource_id: number;
}

export interface PreviewCheckInResponse {
  reservation_id: number;
  resource_id: number;
  holder_name: string;
  start_time: string;
  end_time: string;
  confirmation_token: string;
  expires_at: string;
}

// Step 2: Confirm the check-in after the identity check.
export interface VerifyCheckInRequest {
  qr_token: string;
  resource_id: number;
  confirmation_token: string;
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

  // Get reservation details before confirming the check-in.
  previewCheckIn(
    data: PreviewCheckInRequest
  ): Observable<PreviewCheckInResponse> {
    return this.http.post<PreviewCheckInResponse>(
      `${this.apiUrl}/preview`,
      data,
      { withCredentials: true }
    );
  }

  // Confirm check-in using the token received from the preview.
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
