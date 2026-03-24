// app/services/message.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Message } from '../classes/message';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class MessageService {
  private readonly apiUrl = environment.apiUrl + '/messages';

  constructor(private readonly http: HttpClient) {}

  /* // ko dodas koncerte tle klices za title in das tm v html
  getConcertInfo(concertId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/${concertId}/info`);
  }*/

  getMessages(concertId: string, before?: Date, limit = 20): Observable<Message[]> {
    const params: any = { limit };

    if (before) params.before = before;

    return this.http
      .get<Message[]>(`${this.apiUrl}/${concertId}`, { params })
      .pipe(catchError(this.handleError));
  }

  getMessageById(id: string): Observable<Message> {
    return this.http.get<Message>(`${this.apiUrl}/${id}`).pipe(catchError(this.handleError));
  }

  createMessage(message: Partial<Message>): Observable<Message> {
    return this.http
      .post<Message>(`${this.apiUrl}/${message.concert}`, message)
      .pipe(catchError(this.handleError));
  }

  updateMessage(id: string, message: Partial<Message>): Observable<Message> {
    return this.http
      .put<Message>(`${this.apiUrl}/${id}`, message)
      .pipe(catchError(this.handleError));
  }

  deleteMessage(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(catchError(this.handleError));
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
