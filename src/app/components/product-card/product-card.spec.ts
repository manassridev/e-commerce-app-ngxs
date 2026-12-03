import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Store, provideStore } from '@ngxs/store';
import { Product } from '../../models/product.model';
import { AddToCart } from '../../store/cart/cart.actions';
import { CartState } from '../../store/cart/cart.state';
import { ProductCard } from './product-card';

const product: Product = { id: 7, title: 'Headphones', price: 1299, thumbnail: 'h.png' };

describe('ProductCard', () => {
  let fixture: ComponentFixture<ProductCard>;
  let el: HTMLElement;
  let store: Store;

  const button = (label: string) =>
    Array.from(el.querySelectorAll('button')).find(
      (b) => b.getAttribute('aria-label') === label || b.textContent?.trim() === label,
    )!;
  const quantity = () => el.querySelector('.stepper span')!.textContent!.trim();

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideStore([CartState])],
    });
    store = TestBed.inject(Store);
    fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput('product', product);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => jest.useRealTimers());

  it('renders the image, name and price', () => {
    expect(el.querySelector('img')!.getAttribute('src')).toBe('h.png');
    expect(el.querySelector('.title')!.textContent).toContain('Headphones');
    expect(el.querySelector('.price')!.textContent).toContain('1,299');
  });

  it('starts at quantity 0 with decrease and Add disabled', () => {
    expect(quantity()).toBe('0');
    expect(button('Decrease').disabled).toBe(true);
    expect(button('Add').disabled).toBe(true);
  });

  it('enables Add once the quantity is above 0', async () => {
    button('Increase').click();
    await fixture.whenStable();
    expect(quantity()).toBe('1');
    expect(button('Add').disabled).toBe(false);
    expect(button('Decrease').disabled).toBe(false);
  });

  it('disables Add again when the quantity is decreased back to 0', async () => {
    button('Increase').click();
    await fixture.whenStable();
    button('Decrease').click();
    await fixture.whenStable();

    expect(quantity()).toBe('0');
    expect(button('Add').disabled).toBe(true);
  });

  it('increments and decrements the quantity', async () => {
    button('Increase').click();
    button('Increase').click();
    button('Increase').click();
    await fixture.whenStable();
    expect(quantity()).toBe('3');

    button('Decrease').click();
    await fixture.whenStable();
    expect(quantity()).toBe('2');
  });

  it('does not dispatch anything when the quantity is 0', () => {
    const dispatch = jest.spyOn(store, 'dispatch');
    button('Add').click();
    expect(dispatch).not.toHaveBeenCalled();
    expect(store.selectSnapshot(CartState.items)).toEqual([]);
  });

  it('dispatches AddToCart with the selected quantity and resets to 0', async () => {
    const dispatch = jest.spyOn(store, 'dispatch');
    button('Increase').click();
    button('Increase').click();
    await fixture.whenStable();
    button('Add').click();
    await fixture.whenStable();
    expect(dispatch).toHaveBeenCalledWith(new AddToCart(product, 2));
    expect(store.selectSnapshot(CartState.totalQuantity)).toBe(2);
    expect(quantity()).toBe('0');
    expect(el.querySelector<HTMLButtonElement>('.add')!.disabled).toBe(true);
  });

  it('shows "Added" for few seconds after adding', () => {
    jest.useFakeTimers();
    button('Increase').click();
    fixture.detectChanges();
    button('Add').click();
    fixture.detectChanges();
    expect(el.querySelector('.add')!.textContent).toContain('Added');
    jest.advanceTimersByTime(1200);
    fixture.detectChanges();
    expect(el.querySelector('.add')!.textContent!.trim()).toBe('Add');
  });
});
