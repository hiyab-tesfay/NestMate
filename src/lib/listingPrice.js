export function parseMonthlyRent(value) {
  const text = value.trim();
  if (!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.00)?$/.test(text)) return null;
  const amount = Number(text.replace(/^\$/, '').replace(/,/g, ''));
  return Number.isSafeInteger(amount) && amount > 0 && amount <= 2_147_483_647
    ? amount : null;
}
