import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule, UpperCasePipe, DatePipe } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../services/auth-services';

@Component({
  standalone: true,
  selector: 'app-payment-success',
  imports: [CommonModule, RouterLink, UpperCasePipe, DatePipe],
  templateUrl: './payment-success.html',
})
export class PaymentSuccessComponent implements OnInit {
  sessionId = '';
  loading = true;
  error = '';
  order: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private auth: AuthService,
  ) {}

  ngOnInit() {
    this.sessionId = this.route.snapshot.queryParamMap.get('session_id') || '';

    if (!this.sessionId) {
      this.loading = false;
      this.error = 'Manjka session_id v URL-ju.';
      return;
    }

    const token = this.auth.getToken();
    if (!token) {
      this.loading = false;
      this.error = 'Za ogled naročila se moraš prijaviti.';
      return;
    }

    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });

    this.http
      .get(`${environment.apiUrl}/payments/sessions/${this.sessionId}`, { headers })
      .subscribe({
        next: (res: any) => {
          this.order = res.order;
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          if (err?.status === 401) {
            this.error = 'Seja je potekla – prosim prijavi se ponovno.';
          } else if (err?.status === 404) {
            this.error = 'Naročilo za ta session_id ne obstaja (mogoče je bil napačen URL).';
          } else {
            this.error = err?.error?.message || 'Napaka pri pridobivanju naročila.';
          }
        },
      });
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  goToProfileTickets(): void {
    // če imaš na profilu anchor #tickets, bo lepo scrollalo
    this.router.navigate(['/profile-view'], { fragment: 'tickets' });
  }

  get totalAmountEur(): number {
    const ticket = Number(this.order?.unitAmount || 0);
    const transport = Number(this.order?.transportUnitAmount || 0);
    const qty = Number(this.order?.quantity || 0);
    return ((ticket + transport) * qty) / 100;
  }
}
