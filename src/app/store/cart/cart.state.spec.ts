import { TestBed } from '@angular/core/testing';
import { Store, provideStore } from '@ngxs/store';
import { Product } from '../../models/product.model';
import { AddToCart, ClearCart, RemoveFromCart, UpdateCartQuantity } from './cart.actions';
import { CartState } from './cart.state';

const phone: Product = { id: 1, title: 'Phone', price: 0.1, thumbnail: 'p.png' };
const cover: Product = { id: 2, title: 'Cover', price: 0.2, thumbnail: 'c.png' };

describe('CartState', () => {
  let store: Store;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideStore([CartState])] });
    store = TestBed.inject(Store);
  });

  it('starts empty', () => {
    expect(store.selectSnapshot(CartState.items)).toEqual([]);
    expect(store.selectSnapshot(CartState.totalQuantity)).toBe(0);
    expect(store.selectSnapshot(CartState.grandTotal)).toBe(0);
  });

  describe('AddToCart', () => {
    it('adds a product with the chosen quantity', () => {
      store.dispatch(new AddToCart(phone, 3));
      expect(store.selectSnapshot(CartState.items)).toEqual([{ ...phone, quantity: 3 }]);
    });

    it('defaults the quantity to 1', () => {
      store.dispatch(new AddToCart(phone));
      expect(store.selectSnapshot(CartState.totalQuantity)).toBe(1);
    });

    it('merges quantities when the same product is added again', () => {
      store.dispatch(new AddToCart(phone, 2));
      store.dispatch(new AddToCart(phone, 1));
      expect(store.selectSnapshot(CartState.items)).toHaveLength(1);
      expect(store.selectSnapshot(CartState.totalQuantity)).toBe(3);
    });

    it.each([0, -2])('ignores a non-positive quantity (%i)', (quantity) => {
      store.dispatch(new AddToCart(phone, quantity));
      expect(store.selectSnapshot(CartState.items)).toEqual([]);
    });

    it('never mutates the previous items array', () => {
      store.dispatch(new AddToCart(phone, 1));
      const before = store.selectSnapshot(CartState.items);
      store.dispatch(new AddToCart(phone, 1));
      expect(store.selectSnapshot(CartState.items)).not.toBe(before);
      expect(before[0].quantity).toBe(1);
    });
  });

  describe('UpdateCartQuantity', () => {
    beforeEach(() => store.dispatch(new AddToCart(phone, 2)));

    it('sets the new quantity', () => {
      store.dispatch(new UpdateCartQuantity(phone.id, 5));
      expect(store.selectSnapshot(CartState.totalQuantity)).toBe(5);
    });

    it.each([0, -1])('removes the item when the quantity drops to %i', (quantity) => {
      store.dispatch(new UpdateCartQuantity(phone.id, quantity));
      expect(store.selectSnapshot(CartState.items)).toEqual([]);
    });
  });

  it('RemoveFromCart removes only the matching item', () => {
    store.dispatch(new AddToCart(phone, 1));
    store.dispatch(new AddToCart(cover, 1));
    store.dispatch(new RemoveFromCart(phone.id));
    expect(store.selectSnapshot(CartState.items).map((i) => i.id)).toEqual([cover.id]);
  });

  it('ClearCart empties the cart', () => {
    store.dispatch(new AddToCart(phone, 1));
    store.dispatch(new ClearCart());
    expect(store.selectSnapshot(CartState.items)).toEqual([]);
  });

  it('computes the grand total without floating-point drift', () => {
    store.dispatch(new AddToCart(phone, 1));
    store.dispatch(new AddToCart(cover, 1));
    expect(store.selectSnapshot(CartState.grandTotal)).toBe(0.3);
  });
});
