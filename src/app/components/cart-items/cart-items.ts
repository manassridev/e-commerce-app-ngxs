import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Store } from '@ngxs/store';
import { RemoveFromCart, UpdateCartQuantity } from '../../store/cart/cart.actions';
import { CartState } from '../../store/cart/cart.state';

@Component({
  selector: 'app-cart-items',
  imports: [CurrencyPipe],
  templateUrl: './cart-items.html',
  styleUrl: './cart-items.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartItems {
  private readonly store = inject(Store);

  protected readonly items = this.store.selectSignal(CartState.items);
  protected readonly grandTotal = this.store.selectSignal(CartState.grandTotal);

  protected setQuantity(id: number, quantity: number): void {
    this.store.dispatch(new UpdateCartQuantity(id, quantity));
  }

  protected remove(id: number): void {
    this.store.dispatch(new RemoveFromCart(id));
  }
}
