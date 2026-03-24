import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GlobalLoadingComponent } from '../loading/loading';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GlobalLoadingComponent],
  template: `
    <body>
      <app-global-loading></app-global-loading>
      <router-outlet></router-outlet>
    </body>
  `,
})
export class Root {}
