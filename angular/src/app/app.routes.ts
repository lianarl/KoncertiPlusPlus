// app/routes.ts
import { Routes } from '@angular/router';
import { UserLayout } from './components/layouts/user-layout/user-layout';
import { AdminLayout } from './components/layouts/admin-layout/admin-layout';
//import { MinimalLayout } from './components/layouts/minimal-layout/minimal-layout';

// Guards
import { AuthGuard } from './guards/auth-guard';
import { AdminGuard } from './guards/admin-guard';
import { GuestGuard } from './guards/guest-guard';

// Components
import { Homepage } from './components/homepage/homepage';
import { Checkout } from './components/tickets/checkout/checkout';
import { ArtistList } from './components/artists/artist_list';
import { ChatComponent } from './components/chat/chat-room/chat';
import { ContactComponent } from './components/contact/contact';
import { DbComponent } from './components/db/db';
import { RegisterComponent } from './components/auth/register/register';
import { LoginComponent } from './components/auth/login/login';
import { ResetPasswordComponent } from './components/auth/reset-password/reset-password';
import { ForgotPasswordComponent } from './components/auth/forgot-password/forgot-password';
import { ProfileViewComponent } from './components/profile/profile-view/profile-view';
import { ProfileEditComponent } from './components/profile/profile-edit/profile-edit';
import { VerifyEmailComponent } from './components/verify-email/verify-email';
import { SpotifyCallbackComponent } from './components/spotify/spotify';
import { ConcertListComponent } from './components/concerts/concert-list/concert-list';
import { ConcertDetailComponent } from './components/concerts/concert-detail/concert-detail';
import { PaymentSuccessComponent } from './components/tickets/checkout/payment-success';
import { PaymentCancelComponent } from './components/tickets/checkout/payment-cancel';

// Admin Components
// import { AdminUsers } from './components/admin/admin-users/admin-users';
import { AdminAddConcertComponent } from './components/admin/admin-add-concert/admin-add-concert';
import { AdminAddArtistComponent } from './components/admin/admin-add-artist/admin-add-artist';
import { AdminDashboard } from './components/admin/admin-dashboard/admin-dashboard';
import { AdminConcerts } from './components/admin/admin-concerts/admin-concerts';
import { AdminArtists } from './components/admin/admin-artists/admin-artists';
import { AdminUsers } from './components/admin/admin-users/admin-users';
import { AdminTickets } from './components/admin/admin-tickets/admin-tickets';
import { AdminContacts } from './components/admin/admin-contacts/admin-contacts';
import { AdminOrders } from './components/admin/admin-orders/admin-orders';

// Error Components
import { ForbiddenComponent } from './components/errors/forbidden.component';
import { NotFoundComponent } from './components/errors/not-found.component';

// Info Components
import { FaqComponent } from './components/faq/faq';
import { PrivacyComponent } from './components/privacy/privacy';
import { TermsComponent } from './components/terms/terms';

export const routes: Routes = [
  // vse ostal javene poti ki nimajo standardnega headerja in footerja, NE POZABI OVIT V <app-minimal-layout> GLEJ CHECKOUT PRIMER
  { path: 'register', component: RegisterComponent, canActivate: [GuestGuard] },
  { path: 'login', component: LoginComponent, canActivate: [GuestGuard] },
  { path: 'forgot-password', component: ForgotPasswordComponent, canActivate: [GuestGuard] },
  { path: 'reset-password', component: ResetPasswordComponent, canActivate: [GuestGuard] },
  { path: 'verify-email', component: VerifyEmailComponent, canActivate: [GuestGuard] },

  // vse ostal privatne poti ki nimajo standardnega headerja in footerja, NE POZABI OVIT V <app-minimal-layout> GLEJ CHECKOUT PRIMER
  { path: 'checkout', component: Checkout, canActivate: [AuthGuard] },

  // javne poti za guesta vse kar ima standardni header in footer (uporabljen UserLayout)
  {
    path: '',
    component: UserLayout,
    children: [
      { path: '', component: Homepage },
      { path: 'artists', component: ArtistList },
      { path: 'concerts', component: ConcertListComponent },
      { path: 'concerts/:id', component: ConcertDetailComponent },
      { path: 'contacts', component: ContactComponent },
      { path: 'faq', component: FaqComponent },
      { path: 'privacy', component: PrivacyComponent },
      { path: 'terms', component: TermsComponent },
    ],
  },
  // privatne poti za userja vse kar ima standardni header in footer(uporabljen UserLayout)
  {
    path: '',
    component: UserLayout,
    children: [
      // tukaj pride druga chat komponenta npr ChatVipComponent, kjer je vip na true
      { path: 'chat/vip/:concertId', component: ChatComponent, canActivate: [AuthGuard] },
      { path: 'chat/:concertId', component: ChatComponent, canActivate: [AuthGuard] },
      { path: 'contacts', component: ContactComponent, canActivate: [AuthGuard] },
      { path: 'db', component: DbComponent }, // das pol na adminguard
      { path: 'profile-view', component: ProfileViewComponent, canActivate: [AuthGuard] },
      { path: 'profile-edit', component: ProfileEditComponent, canActivate: [AuthGuard] },
      { path: 'spotify/callback', component: SpotifyCallbackComponent, canActivate: [AuthGuard] },
    ],
  },
  // sprva namenjen za tiste poti ki nimajo standardnega headerja in footerja (ne dela kot sem si zamislil)
  /*{
    path: '',
    component: MinimalLayout,
    children: [
        { path: 'checkout', component: Checkout}
    ]
  },*/
  // admin routes ki uporabljajo admin layout
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [AuthGuard, AdminGuard], // kdr testiras in nisi prijavljen zakomentiraj tole vrstico sicer te ne spusti notri
    children: [
      { path: '', component: AdminDashboard },
      { path: 'add-concert', component: AdminAddConcertComponent },
      { path: 'add-artist', component: AdminAddArtistComponent },
      { path: 'concerts', component: AdminConcerts },
      { path: 'artists', component: AdminArtists },
      { path: 'users', component: AdminUsers },
      { path: 'tickets', component: AdminTickets },
      { path: 'contacts', component: AdminContacts },
      { path: 'orders', component: AdminOrders },
    ],
  },
  { path: 'payment/success', component: PaymentSuccessComponent },
  { path: 'payment/cancel', component: PaymentCancelComponent },
  // Error pages
  { path: '403', component: ForbiddenComponent },
  { path: '404', component: NotFoundComponent },
  // splosni redirect ce dosotpa do neveljavnega naslova
  { path: '**', component: NotFoundComponent },
];
