import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideStore } from '@ngxs/store';
import { of } from 'rxjs';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { CartState } from '../../store/cart/cart.state';
import { ProductsState } from '../../store/products/products.state';
import { ProductList } from './product-list';

const products: Product[] = [
  { id: 1, title: 'Red Lipstick', price: 299, thumbnail: 'a.png' },
  { id: 2, title: 'Blue Laptop', price: 49999, thumbnail: 'b.png' },
  { id: 3, title: 'Lip Balm', price: 99, thumbnail: 'c.png' },
];

describe('ProductList search', () => {
  let fixture: ComponentFixture<ProductList>;
  let el: HTMLElement;

  const input = () => el.querySelector<HTMLInputElement>('#product-search')!;
  const titles = () =>
    Array.from(el.querySelectorAll('app-product-card .title')).map((t) => t.textContent!.trim());
  const type = async (text: string) => {
    input().value = text;
    input().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [ProductList],
      providers: [
        provideStore([ProductsState, CartState]),
        { provide: ProductService, useValue: { getProducts: jest.fn(() => of(products)) } },
      ],
    });
    fixture = TestBed.createComponent(ProductList);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the search box above all product cards', () => {
    expect(input()).toBeTruthy();
    expect(titles()).toHaveLength(3);
    expect(el.querySelector('.count')!.textContent).toContain('3 of 3');
  });

  it('filters the cards as the user types', async () => {
    await type('lip');

    expect(titles()).toEqual(['Red Lipstick', 'Lip Balm']);
    expect(el.querySelector('.count')!.textContent).toContain('2 of 3');
  });

  it('shows an empty state when nothing matches, and can be cleared from it', async () => {
    await type('watch');

    expect(titles()).toEqual([]);
    expect(el.querySelector('.status')!.textContent).toContain('No products match “watch”');

    el.querySelector<HTMLButtonElement>('.status button')!.click();
    await fixture.whenStable();
    expect(titles()).toHaveLength(3);
    expect(input().value).toBe('');
  });

  it('clears the search with the ✕ button', async () => {
    await type('laptop');
    el.querySelector<HTMLButtonElement>('.clear')!.click();
    await fixture.whenStable();

    expect(titles()).toHaveLength(3);
    expect(el.querySelector('.clear')).toBeNull();
  });
});
