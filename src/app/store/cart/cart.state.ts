import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { CartItem } from '../../models/product.model';
import { AddToCart, ClearCart, RemoveFromCart, UpdateCartQuantity } from './cart.actions';

export interface CartStateModel {
  items: CartItem[];
}

@State<CartStateModel>({
  name: 'cart',
  defaults: { items: [] },
})
@Injectable()
export class CartState {
  @Selector()
  static items(state: CartStateModel): CartItem[] {
    return state.items;
  }

  @Selector()
  static totalQuantity(state: CartStateModel): number {
    return state.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  @Selector()
  static grandTotal(state: CartStateModel): number {
    const cents = state.items.reduce(
      (sum, item) => sum + Math.round(item.price * 100) * item.quantity,
      0,
    );
    return cents / 100;
  }

  @Action(AddToCart)
  add(ctx: StateContext<CartStateModel>, { product, quantity }: AddToCart) {
    if (quantity < 1) return;
    const items = ctx.getState().items;
    const existing = items.find((i) => i.id === product.id);

    ctx.patchState({
      items: existing
        ? items.map((i) => (i.id === product.id ? { ...i, quantity: i.quantity + quantity } : i))
        : [
            ...items,
            {
              id: product.id,
              title: product.title,
              price: product.price,
              thumbnail: product.thumbnail,
              quantity,
            },
          ],
    });
  }

  @Action(UpdateCartQuantity)
  updateQuantity(ctx: StateContext<CartStateModel>, { productId, quantity }: UpdateCartQuantity) {
    const items = ctx.getState().items;
    ctx.patchState({
      items:
        quantity < 1
          ? items.filter((i) => i.id !== productId)
          : items.map((i) => (i.id === productId ? { ...i, quantity } : i)),
    });
  }

  @Action(RemoveFromCart)
  remove(ctx: StateContext<CartStateModel>, { productId }: RemoveFromCart) {
    ctx.patchState({ items: ctx.getState().items.filter((i) => i.id !== productId) });
  }

  @Action(ClearCart)
  clear(ctx: StateContext<CartStateModel>) {
    ctx.patchState({ items: [] });
  }
}
