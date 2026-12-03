import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngxs/store';
import { CartState } from '../../store/cart/cart.state';
import { CartItems } from '../cart-items/cart-items';

@Component({
  selector: 'app-cart-flyout',
  imports: [CartItems, RouterLink],
  templateUrl: './cart-flyout.html',
  styleUrl: './cart-flyout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.open]': 'open()',
    '(document:keydown.escape)': 'open() && close.emit()',
  },
})
export class CartFlyout {
  readonly open = input(false);
  readonly close = output<void>();

  protected readonly count = inject(Store).selectSignal(CartState.totalQuantity);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  constructor() {
    effect(() => {
      if (this.open()) this.panel().nativeElement.focus();
    });
  }
}
