import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Store } from '@ngxs/store';
import { Product } from '../../models/product.model';
import { AddToCart } from '../../store/cart/cart.actions';

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  private readonly store = inject(Store);

  readonly product = input.required<Product>();
  protected readonly quantity = signal(0);
  protected readonly justAdded = signal(false);
  private resetTimer?: ReturnType<typeof setTimeout>;

  protected decrement(): void {
    this.quantity.update((q) => Math.max(0, q - 1));
  }

  protected increment(): void {
    this.quantity.update((q) => Math.min(99, q + 1));
  }

  protected add(): void {
    const quantity = this.quantity();
    if (quantity === 0) return;
    this.store.dispatch(new AddToCart(this.product(), quantity));
    this.quantity.set(0);
    this.justAdded.set(true);
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.justAdded.set(false), 1200);
  }
}
