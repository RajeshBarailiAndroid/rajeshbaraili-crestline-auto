import { Component } from '@angular/core';
import { SITE } from '../app.config';

@Component({
  selector: 'app-footer',
  standalone: true,
  template: `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div><strong>Shop</strong><a href="#inventory">New cars</a><a href="#inventory">Used cars</a><a href="#inventory">Certified pre-owned</a></div>
          <div><strong>Sell &amp; Finance</strong><a href="#sell">Sell your car</a><a href="#finance">Pre-qualify</a><a href="#finance">Payment calculator</a></div>
          <div><strong>Service</strong><a href="#service">Book service</a><a href="#service">Parts</a><a href="#service">Collision repair</a></div>
          <div><strong>Company</strong><a href="#locations">Locations</a><a href="#top">About us</a><a href="#top">Contact</a></div>
        </div>
        <p class="copyright">© {{ year }} {{ site.name }}. All rights reserved.</p>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  site = SITE;
  year = new Date().getFullYear();
}
