import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Shop',
    loadComponent: () => import('./pages/product-list/product-list').then((m) => m.ProductList),
  },
  {
    path: 'cart',
    title: 'Your cart',
    loadComponent: () => import('./pages/cart/cart').then((m) => m.CartPage),
  },
  { path: '**', redirectTo: '' },
];
