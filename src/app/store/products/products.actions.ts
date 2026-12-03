export class LoadProducts {
  static readonly type = '[Products] Load';
}

export class SetProductSearch {
  static readonly type = '[Products] Set Search';
  constructor(public readonly query: string) {}
}
