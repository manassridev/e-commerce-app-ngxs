import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngxs/store';
import { App } from './app';
import { CartState } from './store/cart/cart.state';
import { ProductsState } from './store/products/products.state';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let el: HTMLElement;

  const flyout = () => el.querySelector('app-cart-flyout')!;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideStore([ProductsState, CartState]),
      ],
    });
    fixture = TestBed.createComponent(App);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('renders the header with a cart button', () => {
    expect(el.querySelector('.brand')!.textContent).toContain('E-shop');
    expect(el.querySelector('.cart-btn')).toBeTruthy();
  });

  it('opens the flyout when the cart icon is clicked', async () => {
    expect(flyout().classList).not.toContain('open');

    (el.querySelector('.cart-btn') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(flyout().classList).toContain('open');
  });

  it.each([
    ['the close button', () => (el.querySelector('.close') as HTMLButtonElement).click()],
    ['the backdrop', () => (el.querySelector('.backdrop') as HTMLElement).click()],
    [
      'the Escape key',
      () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
    ],
  ])('closes the flyout via %s', async (_label, closeAction) => {
    (el.querySelector('.cart-btn') as HTMLButtonElement).click();
    await fixture.whenStable();

    closeAction();
    await fixture.whenStable();

    expect(flyout().classList).not.toContain('open');
  });
});
