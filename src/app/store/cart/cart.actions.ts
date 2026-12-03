import { Product } from '../../models/product.model';

export class AddToCart {
  static readonly type = '[Cart] Add';
  constructor(
    public readonly product: Product,
    public readonly quantity: number = 1,
  ) {}
}

export class UpdateCartQuantity {
  static readonly type = '[Cart] Update Quantity';
  constructor(
    public readonly productId: number,
    public readonly quantity: number,
  ) {}
}

export class RemoveFromCart {
  static readonly type = '[Cart] Remove';
  constructor(public readonly productId: number) {}
}

export class ClearCart {
  static readonly type = '[Cart] Clear';
}
