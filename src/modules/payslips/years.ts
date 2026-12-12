const thisYear = new Date().getFullYear();
export const YEARS = Array.from({ length: 6 }, (_, i) => thisYear - i);
