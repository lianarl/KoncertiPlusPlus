// app/layouts/main-layout/main-layout.component.ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UserHeader } from '../../shared/user-header/user-header';
import { UserFooter } from '../../shared/user-footer/user-footer';

@Component({
  selector: 'app-user-layout',
  standalone: true,
  imports: [RouterOutlet, UserHeader, UserFooter],
  template: `
    <app-user-header></app-user-header>
    <router-outlet></router-outlet>
    <app-user-footer></app-user-footer>
  `,
})
export class UserLayout {}
