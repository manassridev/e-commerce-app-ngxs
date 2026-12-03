import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Store } from '@ngxs/store';
import { ProductCard } from '../../components/product-card/product-card';
import { LoadProducts, SetProductSearch } from '../../store/products/products.actions';
import { ProductsState } from '../../store/products/products.state';

@Component({
  selector: 'app-product-list',
  imports: [ProductCard],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductList implements OnInit {
  private readonly store = inject(Store);

  protected readonly products = this.store.selectSignal(ProductsState.items);
  protected readonly filteredProducts = this.store.selectSignal(ProductsState.filteredItems);
  protected readonly searchQuery = this.store.selectSignal(ProductsState.searchQuery);
  protected readonly loading = this.store.selectSignal(ProductsState.loading);
  protected readonly error = this.store.selectSignal(ProductsState.error);

  ngOnInit(): void {
    if (this.products().length === 0) this.reload();
  }

  protected search(query: string): void {
    this.store.dispatch(new SetProductSearch(query));
  }

  protected reload(): void {
    this.store.dispatch(new LoadProducts());
  }
}
