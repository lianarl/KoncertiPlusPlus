import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../services/auth-services';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { LoadingService } from '../../../services/loading-services';

@Component({
  selector: 'app-user-header',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './user-header.html',
})
export class UserHeader implements OnInit {
  isLoggedIn = false;
  isAdmin = false;

  constructor(
    private authService: AuthService,
    private loadingService: LoadingService,
  ) {}

  ngOnInit(): void {
    // Subscribe na spremembe login statusa
    this.authService.loggedIn$.subscribe((status) => {
      this.isLoggedIn = status;
      // Preveri admin status ko se login status spremeni
      if (status) {
        this.isAdmin = this.authService.isAdmin();
      } else {
        this.isAdmin = false;
      }
    });
  }

  logout(): void {
    this.loadingService.show();
    this.authService.logout();
    this.isLoggedIn = false;
  }
}
