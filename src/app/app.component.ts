import { Component } from '@angular/core';
import { HeaderComponent } from './components/header.component';
import { HomeComponent } from './components/home.component';
import { FooterComponent } from './components/footer.component';
import { ChatWidgetComponent } from './components/chat-widget.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [HeaderComponent, HomeComponent, FooterComponent, ChatWidgetComponent],
  template: `
    <app-header />
    <main id="top"><app-home /></main>
    <app-footer />
    <app-chat-widget />
  `,
})
export class AppComponent {}
