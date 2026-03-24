import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

interface GenerateDescriptionRequest {
  title: string;
  artists: string[];
  genre: string;
  venue: string;
  date: string;
}

interface GenerateDescriptionResponse {
  success: boolean;
  message: string;
  data: {
    description: string;
  };
}

interface GenerateProgramRequest {
  genre: string;
  venue: string;
  transportOptions: string[];
}

interface GenerateProgramResponse {
  success: boolean;
  message: string;
  data: {
    program: string;
    similarBlueprints: Array<{
      name: string;
      genre: string;
      similarity: number;
    }>;
  };
}

@Injectable({
  providedIn: 'root',
})
export class BlueprintService {
  private apiUrl = `${environment.apiUrl}/blueprint`;

  constructor(private http: HttpClient) {}

  generateDescription(data: GenerateDescriptionRequest): Observable<GenerateDescriptionResponse> {
    return this.http.post<GenerateDescriptionResponse>(`${this.apiUrl}/generate-description`, data);
  }

  generateProgram(data: GenerateProgramRequest): Observable<GenerateProgramResponse> {
    return this.http.post<GenerateProgramResponse>(`${this.apiUrl}/generate-program`, data);
  }
}
