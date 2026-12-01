import { Injectable, inject } from '@angular/core';
import {
  ResourceListResponse,
  ApiResourceDetail,
  ApiResourceSummary,
  AvailabilityResponse
} from '../../models/resource.model';
import { HttpClient } from '@angular/common/http';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ResourceService {

  private http = inject(HttpClient);

  private apiUrl = '/api/v1/resources';

  // Fetch paginated resources from FastAPI.
  getResourcesFromApi(
    page: number = 1,
    pageSize: number = 20
  ): Observable<ResourceListResponse> {
    return this.http.get<ResourceListResponse>(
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

  // Fetch every resource page from FastAPI.
  getAllResourcesFromApi(): Observable<ApiResourceSummary[]> {
    return this.getResourcesFromApi(1, 100).pipe(

      // Continue requesting pages until all resources are loaded.
      expand(response => {
        const loadedCount = response.page * response.page_size;

        if (loadedCount < response.total) {
          return this.getResourcesFromApi(
            response.page + 1,
            100
          );
        }

        return EMPTY;
      }),

      // Extract resources from each page.
      map(response => response.items),

      // Combine the pages into one array.
      reduce(
        (allResources, pageResources) => [
          ...allResources,
          ...pageResources
        ],
        [] as ApiResourceSummary[]
      )
    );
  }

  // Fetch detailed information about one resource.
  getResourceFromApi(id: number): Observable<ApiResourceDetail> {
    return this.http.get<ApiResourceDetail>(
      `${this.apiUrl}/${id}`,
      { withCredentials: true }
    );
  }

  // Check whether a resource is available for the selected time.
  checkAvailability(
    resourceId: number,
    startTime: string,
    endTime: string
  ): Observable<AvailabilityResponse> {
    return this.http.get<AvailabilityResponse>(
      `${this.apiUrl}/${resourceId}/availability`,
      {
        withCredentials: true,
        params: {
          start_time: startTime,
          end_time: endTime
        }
      }
    );
  }

}
