import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../services/auth-services';

@Component({
  standalone: true,
  selector: 'app-payment-cancel',
  imports: [CommonModule, RouterLink],
  templateUrl: './payment-cancel.html',
})
export class PaymentCancelComponent implements OnInit {
  orderId = '';
  loading = true;
  message = '';
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private auth: AuthService,
  ) {}

  ngOnInit() {
    this.orderId = this.route.snapshot.queryParamMap.get('order_id') || '';

    if (!this.orderId) {
      this.loading = false;
      this.error = 'Manjka order_id v URL-ju.';
      return;
    }

    const token = this.auth.getToken();
    if (!token) {
      this.loading = false;
      this.error = 'Za preklic naročila se moraš prijaviti.';
      return;
    }

    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });

    this.http
      .post(`${environment.apiUrl}/payments/orders/${this.orderId}/cancel`, {}, { headers })
      .subscribe({
        next: (res: any) => {
          this.loading = false;
          this.message = res.message || 'Order preklican.';
        },
        error: (err) => {
          this.loading = false;
          if (err?.status === 401) {
            this.error = 'Seja je potekla – prosim prijavi se ponovno.';
          } else {
            this.error = err?.error?.message || 'Napaka pri preklicu.';
          }
        },
      });
  }

  goBack(): void {
    // če želiš: vrni na checkout ali koncert list
    this.router.navigate(['/concerts']);
  }
}
