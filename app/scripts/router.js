// Which page each address shows. Every page is its own file, fetched the first time it is opened.

export const pages = [
  { path: '/', label: 'Overview', open: () => import('../pages/overview.js') },
  { path: '/plan', label: 'Plan', open: () => import('../pages/plan.js') },
  { path: '/spending', label: 'Spending', open: () => import('../pages/spending.js') },
  { path: '/bills', label: 'Bills', open: () => import('../pages/bills.js') },
  { path: '/goals', label: 'Goals', open: () => import('../pages/goals.js') },
  { path: '/debts', label: 'Debts', open: () => import('../pages/debts.js') },
  { path: '/calculators', label: 'Calculators', open: () => import('../pages/calculators.js') },
  { path: '/guide', label: 'Guide', open: () => import('../pages/guide.js') },
  { path: '/book', label: 'Your book', open: () => import('../pages/book.js') },
];

/** "#/bills" -> the Bills page; anything unknown -> null. */
export function pageForHash(hash) {
  const path = (hash || '#/').replace(/^#/, '').split('?')[0] || '/';
  return pages.find((page) => page.path === path) || null;
}

export function navLinks(currentPath) {
  return pages.map((page) => `<a href="#${page.path}"${page.path === currentPath ? ' aria-current="page"' : ''}>${page.label}</a>`).join('');
}
