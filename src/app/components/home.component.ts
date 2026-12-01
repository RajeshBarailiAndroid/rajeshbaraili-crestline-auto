import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type Condition = 'all' | 'new' | 'used' | 'certified';

interface Vehicle {
  condition: Exclude<Condition, 'all'>;
  name: string;
  detail: string;
  price: string;
  image?: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule],
  template: `
    <!-- HERO + SEARCH -->
    <section class="hero">
      <div class="container hero-row">
        <div class="hero-copy">
          <h1>Find your next car. Drive it home today.</h1>
          <p>Shop new and used vehicles, get a firm offer on your trade-in and pre-qualify for financing — all in one place.</p>
        </div>

        <form class="search-card" (ngSubmit)="search()">
          <div class="tabs" role="tablist" aria-label="Vehicle condition">
            @for (t of tabs; track t.id) {
              <button type="button" role="tab" [attr.aria-selected]="tab() === t.id"
                      [class.active]="tab() === t.id" (click)="tab.set(t.id)">{{ t.label }}</button>
            }
          </div>
          <div class="field-grid">
            <label>Make
              <select name="make" [(ngModel)]="make">
                <option value="">All makes</option>
                @for (m of makes; track m) { <option [value]="m">{{ m }}</option> }
              </select>
            </label>
            <label>Body style
              <select name="body" [(ngModel)]="body">
                <option value="">All styles</option>
                @for (b of bodies; track b) { <option [value]="b">{{ b }}</option> }
              </select>
            </label>
            <label>Max price
              <select name="price" [(ngModel)]="maxPrice">
                <option value="">No max</option>
                <option value="20000">$20,000</option>
                <option value="30000">$30,000</option>
                <option value="50000">$50,000</option>
              </select>
            </label>
            <label>ZIP code
              <input name="zip" type="text" inputmode="numeric" placeholder="Enter ZIP" [(ngModel)]="zip">
            </label>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Search {{ tabLabel() }} vehicles</button>
        </form>
      </div>
    </section>

    <!-- BODY STYLES -->
    <section id="shop" class="section">
      <div class="container">
        <h2>Shop by body style</h2>
        <div class="body-grid">
          @for (b of bodies; track b) {
            <button type="button" class="body-tile" [class.active]="body === b" (click)="body = b; search()">
              <svg width="96" height="40" viewBox="0 0 96 40" fill="none" stroke="currentColor" stroke-width="2.5"
                   stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M6 28h6m20 0h32m20 0h6V20l-12-4-12-10H30L18 16 6 19z"/>
                <circle cx="22" cy="29" r="6"/><circle cx="74" cy="29" r="6"/>
              </svg>
              {{ b }}
            </button>
          }
        </div>
      </div>
    </section>

    <!-- FEATURED -->
    <section id="inventory" class="section">
      <div class="container">
        <div class="section-head">
          <h2>Featured vehicles</h2>
          <a href="#inventory" class="link-accent">View all inventory →</a>
        </div>
        @if (filtered().length) {
          <div class="car-grid">
            @for (c of filtered(); track c.name) {
              <article class="car-card">
                <div class="car-photo">
                  @if (c.image) { <img [src]="c.image" [alt]="c.name" loading="lazy"> } @else { <span>[VEHICLE PHOTO]</span> }
                </div>
                <div class="car-body">
                  <span class="tag">{{ c.condition }}</span>
                  <h3>{{ c.name }}</h3>
                  <p>{{ c.detail }}</p>
                  <div class="car-foot">
                    <strong>{{ c.price }}</strong>
                    <a href="#inventory" class="btn btn-outline btn-sm">Details</a>
                  </div>
                </div>
              </article>
            }
          </div>
        } @else {
          <p class="muted">No vehicles match your search. Try another option.</p>
        }
      </div>
    </section>

    <!-- SELL / FINANCE / SERVICE -->
    <section class="section section-alt">
      <div class="container card-grid">
        <div id="sell" class="info-card">
          <h3>Sell or trade your car</h3>
          <p>Enter your VIN or plate and get a firm offer online. We'll buy it even if you don't buy from us.</p>
          <a href="#sell" class="btn btn-primary">Get my offer</a>
        </div>
        <div id="finance" class="info-card">
          <h3>We offer financing</h3>
          <p>Financing for new and used cars, with options for different credit histories. See your rate and monthly payment in minutes.</p>
          <a href="#finance" class="btn btn-dark">Get pre-qualified</a>
        </div>
        <div id="service" class="info-card">
          <h3>Schedule service</h3>
          <p>Oil changes, tires, brakes and repairs by certified technicians. Book a time that works for you.</p>
          <a href="#service" class="btn btn-dark">Book service</a>
        </div>
      </div>
    </section>

    <!-- LOCATIONS -->
    <section id="locations" class="section">
      <div class="container split">
        <div>
          <h2>Find a store near you</h2>
          <p class="muted">Visit us for a test drive, pick up your car or drop it off for service.</p>
          <form class="inline-form">
            <label>City or ZIP <input name="loc" type="text" placeholder="e.g. 33301"></label>
            <button type="submit" class="btn btn-primary">Search</button>
          </form>
        </div>
        <div class="map-box">[MAP]</div>
      </div>
    </section>
  `,
})
export class HomeComponent {
  tabs: { id: Condition; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'new', label: 'New' },
    { id: 'used', label: 'Used' },
    { id: 'certified', label: 'Certified' },
  ];
  bodies = ['SUV', 'Sedan', 'Truck', 'Coupe', 'Minivan', 'Electric'];
  makes = ['[MAKE 1]', '[MAKE 2]', '[MAKE 3]'];

  tab = signal<Condition>('all');
  make = '';
  body = '';
  maxPrice = '';
  zip = '';

  /** Replace with your real inventory (or load it from an API). */
  vehicles: Vehicle[] = [
    { condition: 'new', name: 'Midsize SUV · AWD', detail: '[YEAR MAKE MODEL] · [MILES] mi', price: '[PRICE]' },
    { condition: 'certified', name: 'Compact Sedan', detail: '[YEAR MAKE MODEL] · [MILES] mi', price: '[PRICE]' },
    { condition: 'used', name: 'Crew Cab Pickup', detail: '[YEAR MAKE MODEL] · [MILES] mi', price: '[PRICE]' },
    { condition: 'new', name: 'Electric Crossover', detail: '[YEAR MAKE MODEL] · [MILES] mi', price: '[PRICE]' },
  ];

  private applied = signal<Condition>('all');
  filtered = computed(() =>
    this.applied() === 'all' ? this.vehicles : this.vehicles.filter((v) => v.condition === this.applied()),
  );
  tabLabel = computed(() => (this.tab() === 'all' ? '' : this.tab()));

  search() {
    this.applied.set(this.tab());
    document.getElementById('inventory')?.scrollIntoView({ behavior: 'smooth' });
  }
}
