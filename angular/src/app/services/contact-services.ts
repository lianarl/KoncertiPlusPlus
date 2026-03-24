import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Contact } from '../classes/contact';
import { catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class ContactService {
  private readonly apiUrl = environment.apiUrl + '/contacts'; // prilagodi URL

  constructor(private readonly http: HttpClient) {}

  sendContactMessage(msg: Contact): Observable<Contact> {
    return this.http.post<Contact>(this.apiUrl, msg).pipe(catchError(this.handleError));
  }

  // Admin methods
  getAllContacts(
    page: number = 1,
    limit: number = 30,
    search: string = '',
    status: string = '',
  ): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('search', search)
      .set('status', status);

    return this.http.get(this.apiUrl, { params }).pipe(catchError(this.handleError));
  }

  updateContactStatus(contactId: string, status: string): Observable<any> {
    return this.http
      .put(`${this.apiUrl}/${contactId}/status`, { status })
      .pipe(catchError(this.handleError));
  }

  deleteContact(contactId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${contactId}`).pipe(catchError(this.handleError));
  }

  // Error handler
  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Prišlo je do napake';

    if (error.error instanceof ErrorEvent) {
      // Client-side napaka
      errorMessage = `Napaka: ${error.error.message}`;
    } else {
      // Backend napaka
      errorMessage = error.error?.message || `Napaka ${error.status}: ${error.statusText}`;
    }

    console.error('MessageService error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
