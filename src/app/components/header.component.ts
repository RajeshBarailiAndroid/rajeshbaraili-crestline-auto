import { Component, signal } from '@angular/core';
import { SITE } from '../app.config';

@Component({
  selector: 'app-header',
  standalone: true,
  template: `
    <header class="site-header">
      <div class="container header-row">
        <a href="#top" class="logo">Crestline<span> Auto</span></a>

        <button type="button" class="menu-btn" [attr.aria-expanded]="open()" aria-controls="main-nav"
                aria-label="Toggle menu" (click)="open.set(!open())">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            @if (open()) { <path d="M5 5l14 14M19 5L5 19"/> } @else { <path d="M3 6h18M3 12h18M3 18h18"/> }
          </svg>
        </button>

        <nav id="main-nav" class="main-nav" [class.open]="open()" aria-label="Main">
          @for (l of links; track l.href) {
            <a [href]="l.href" (click)="open.set(false)">{{ l.label }}</a>
          }
          <div class="nav-actions">
            <a [href]="'tel:' + site.phone" class="nav-phone">{{ site.phone }}</a>
            <a href="#signin" class="btn btn-light btn-sm">Sign in</a>
          </div>
        </nav>
      </div>
    </header>
  `,
})
export class HeaderComponent {
  site = SITE;
  open = signal(false);
  links = [
    { href: '#shop', label: 'Shop Cars' },
    { href: '#sell', label: 'Sell / Trade' },
    { href: '#finance', label: 'Financing' },
    { href: '#service', label: 'Service' },
    { href: '#locations', label: 'Locations' },
  ];
}
