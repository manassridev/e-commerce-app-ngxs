import { TestBed } from '@angular/core/testing';
import { Store, provideStore } from '@ngxs/store';
import { Subject, of, throwError } from 'rxjs';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { LoadProducts, SetProductSearch } from './products.actions';
import { ProductsState } from './products.state';

const products: Product[] = [
  { id: 1, title: 'Phone', price: 499, thumbnail: 'p.png' },
  { id: 2, title: 'Laptop', price: 999, thumbnail: 'l.png' },
];

describe('ProductsState', () => {
  let store: Store;
  const getProducts = jest.fn();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideStore([ProductsState]),
        { provide: ProductService, useValue: { getProducts } },
      ],
    });
    store = TestBed.inject(Store);
  });

  it('stores the products returned by the service', () => {
    getProducts.mockReturnValue(of(products));

    store.dispatch(new LoadProducts());

    expect(getProducts).toHaveBeenCalledTimes(1);
    expect(store.selectSnapshot(ProductsState.items)).toEqual(products);
    expect(store.selectSnapshot(ProductsState.loading)).toBe(false);
    expect(store.selectSnapshot(ProductsState.error)).toBeNull();
  });

  it('sets loading while the request is in flight', () => {
    const response = new Subject<Product[]>();
    getProducts.mockReturnValue(response);

    store.dispatch(new LoadProducts());
    expect(store.selectSnapshot(ProductsState.loading)).toBe(true);

    response.next(products);
    response.complete();
    expect(store.selectSnapshot(ProductsState.loading)).toBe(false);
  });

  it('records an error and keeps items empty when the request fails', () => {
    getProducts.mockReturnValue(throwError(() => new Error('network down')));

    store.dispatch(new LoadProducts());

    expect(store.selectSnapshot(ProductsState.items)).toEqual([]);
    expect(store.selectSnapshot(ProductsState.loading)).toBe(false);
    expect(store.selectSnapshot(ProductsState.error)).toMatch(/could not load products/i);
  });

  it('clears a previous error on retry', () => {
    getProducts.mockReturnValueOnce(throwError(() => new Error('fail')));
    getProducts.mockReturnValueOnce(of(products));

    store.dispatch(new LoadProducts());
    store.dispatch(new LoadProducts());

    expect(store.selectSnapshot(ProductsState.error)).toBeNull();
    expect(store.selectSnapshot(ProductsState.items)).toEqual(products);
  });

  describe('search', () => {
    beforeEach(() => {
      getProducts.mockReturnValue(of(products));
      store.dispatch(new LoadProducts());
    });

    it('returns every product when the search is empty', () => {
      expect(store.selectSnapshot(ProductsState.filteredItems)).toEqual(products);
    });

    it.each(['lap', 'LAPTOP', '  laptop  '])(
      'matches product names case-insensitively and ignores surrounding spaces (%p)',
      (query) => {
        store.dispatch(new SetProductSearch(query));
        expect(store.selectSnapshot(ProductsState.filteredItems).map((p) => p.title)).toEqual([
          'Laptop',
        ]);
      },
    );

    it('returns an empty list when nothing matches', () => {
      store.dispatch(new SetProductSearch('tablet'));
      expect(store.selectSnapshot(ProductsState.filteredItems)).toEqual([]);
    });

    it('keeps the full product list untouched', () => {
      store.dispatch(new SetProductSearch('phone'));
      expect(store.selectSnapshot(ProductsState.items)).toEqual(products);
      expect(store.selectSnapshot(ProductsState.searchQuery)).toBe('phone');
    });
  });
});
