import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Concert } from '../classes/concert';

export interface ConcertResponse {
  success: boolean;
  concert?: Concert;
  concerts?: Concert[];
  message?: string;
  pagination?: {
    total: number;
    page: number;
    pages: number;
  };
}

export interface ConcertFilters {
  page?: number;
  limit?: number;
  status?: 'active' | 'cancelled' | 'sold-out' | 'past';
  genre?: string;
  city?: string;
  featured?: boolean;
  search?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

@Injectable({
  providedIn: 'root',
})
export class ConcertService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/concerts`;

  private handleError(error: HttpErrorResponse) {
    console.error('Concert service error:', error);
    return throwError(() => error.error?.message || error.statusText || 'An error occurred');
  }

  /**
   * Get all concerts with optional filters
   */
  getAllConcerts(filters?: ConcertFilters): Observable<ConcertResponse> {
    let params: any = {};
    if (filters) {
      Object.keys(filters).forEach((key) => {
        const value = filters[key as keyof ConcertFilters];
        if (value !== undefined && value !== null) {
          params[key] = value.toString();
        }
      });
    }

    return this.http
      .get<ConcertResponse>(this.apiUrl, { params })
      .pipe(catchError(this.handleError));
  }

  /**
   * Get a single concert by ID
   */
  getConcertById(id: string): Observable<ConcertResponse> {
    return this.http
      .get<ConcertResponse>(`${this.apiUrl}/${id}`)
      .pipe(catchError(this.handleError));
  }

  /**
   * Create a new concert
   */
  createConcert(concertData: FormData): Observable<ConcertResponse> {
    const token = localStorage.getItem('jwt_token');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    return this.http
      .post<ConcertResponse>(this.apiUrl, concertData, {
        headers,
        withCredentials: true, // Include cookies for authentication
      })
      .pipe(catchError(this.handleError));
  }

  /**
   * Update an existing concert
   */
  updateConcert(id: string, concertData: Partial<Concert>): Observable<ConcertResponse> {
    const token = localStorage.getItem('jwt_token'); // Use correct token key
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    });

    return this.http
      .put<ConcertResponse>(`${this.apiUrl}/${id}`, concertData, { headers })
      .pipe(catchError(this.handleError));
  }

  /**
   * Delete a concert
   */
  deleteConcert(id: string): Observable<ConcertResponse> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    return this.http
      .delete<ConcertResponse>(`${this.apiUrl}/${id}`, { headers })
      .pipe(catchError(this.handleError));
  }

  /**
   * Upload concert image
   */
  uploadConcertImage(concertId: string, imageFile: File): Observable<any> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    const formData = new FormData();
    formData.append('image', imageFile);

    return this.http
      .post(`${environment.apiUrl}/uploads/concert/${concertId}`, formData, { headers })
      .pipe(catchError(this.handleError));
  }

  /**
   * Get featured concerts
   */
  getFeaturedConcerts(limit: number = 6): Observable<Concert[]> {
    return this.getAllConcerts({ featured: true, limit, status: 'active' }).pipe(
      map((response) => response.concerts || []),
    );
  }

  /**
   * Search concerts
   */
  searchConcerts(searchTerm: string, filters?: ConcertFilters): Observable<ConcertResponse> {
    return this.getAllConcerts({ ...filters, search: searchTerm });
  }
}
