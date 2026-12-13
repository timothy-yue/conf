export function total(prices: readonly number[]): number {
  //Sum the prices.
  let sum = 0;
  for (const price of prices) {
    sum += price;
  }
  // todo handle discounts
  return sum;
}
