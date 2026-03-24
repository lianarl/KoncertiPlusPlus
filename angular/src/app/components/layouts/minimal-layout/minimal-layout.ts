// app/layouts/main-layout/main-layout.component.ts
import { Component } from '@angular/core';
import { MinimalHeader } from '../../shared/minimal-header/minimal-header';
import { MinimalFooter } from '../../shared/minimal-footer/minimal-footer';

@Component({
  selector: 'app-minimal-layout',
  standalone: true,
  imports: [MinimalHeader, MinimalFooter],
  template: `
    <app-minimal-header></app-minimal-header>
    <ng-content></ng-content>
    <!-- da lhku das vmes kontent med header in footer-->
    <app-minimal-footer></app-minimal-footer>
  `,
})
export class MinimalLayout {}
