import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngxs/store';
import { CartItems } from '../../components/cart-items/cart-items';
import { ClearCart } from '../../store/cart/cart.actions';
import { CartState } from '../../store/cart/cart.state';

@Component({
  selector: 'app-cart-page',
  imports: [CartItems, RouterLink],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPage {
  private readonly store = inject(Store);
  protected readonly count = this.store.selectSignal(CartState.totalQuantity);

  protected clear(): void {
    this.store.dispatch(new ClearCart());
  }
}
