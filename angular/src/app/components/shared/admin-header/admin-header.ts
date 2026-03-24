import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth-services';
import { LoadingService } from '../../../services/loading-services';

@Component({
  selector: 'app-admin-header',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './admin-header.html',
})
export class AdminHeader {
  constructor(
    private authService: AuthService,
    private loadingService: LoadingService,
  ) {}

  logout(): void {
    this.loadingService.show();
    this.authService.logout();
  }
}
