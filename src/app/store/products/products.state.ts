import { Injectable, inject } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { EMPTY, Observable, catchError, tap } from 'rxjs';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { LoadProducts, SetProductSearch } from './products.actions';

export interface ProductsStateModel {
  items: Product[];
  loading: boolean;
  error: string | null;
  searchQuery: string;
}

// Default state for the products state, with an empty list of items, loading set to false, and no error message.
@State<ProductsStateModel>({
  name: 'products',
  defaults: { items: [], loading: false, error: null, searchQuery: '' },
})
@Injectable()
export class ProductsState {
  private readonly productService = inject(ProductService);

  @Selector()
  static items(state: ProductsStateModel): Product[] {
    return state.items;
  }

  @Selector()
  static loading(state: ProductsStateModel): boolean {
    return state.loading;
  }

  @Selector()
  static error(state: ProductsStateModel): string | null {
    return state.error;
  }

  @Selector()
  static searchQuery(state: ProductsStateModel): string {
    return state.searchQuery;
  }

  @Selector()
  static filteredItems(state: ProductsStateModel): Product[] {
    const query = state.searchQuery.trim().toLowerCase();
    if (!query) return state.items;
    return state.items.filter((p) => p.title.toLowerCase().includes(query));
  }

  @Action(SetProductSearch)
  setSearch(ctx: StateContext<ProductsStateModel>, { query }: SetProductSearch): void {
    ctx.patchState({ searchQuery: query });
  }

  @Action(LoadProducts)
  load(ctx: StateContext<ProductsStateModel>): Observable<Product[]> {
    ctx.patchState({ loading: true, error: null });
    return this.productService.getProducts().pipe(
      tap((items) => ctx.patchState({ items, loading: false })),
      catchError(() => {
        ctx.patchState({ loading: false, error: 'Could not load products. Please try again.' });
        return EMPTY;
      }),
    );
  }
}
