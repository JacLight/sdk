/**
 * The Site Features catalogue: one entry per feature a site's `data.features` rows can name.
 *   - pages: the pages the feature runs on. A row keeps each one's address in `pages[key]`.
 *       key      `main` is the feature's own page; any other is named for what it shows (the store's
 *                `product` and `category` pages, the marketplace's `seller` and `sellers` pages)
 *       label    what Site Features calls it
 *       hint     what shows there
 *       default  where it is when the row names none. For `main`, the address itself (`store` → /store);
 *                none: the feature runs only on a page the owner picks. For any other, the path under
 *                the main page (`category` → /store/category); none: the main page itself (/store/<item>).
 *     No pages: the feature takes no page.
 *   - onWithoutRow: ON for a site with no row (only a row saying 'disable' turns it off)
 *   - widget: not a page at all — on every page, or none
 *   - icon: a lucide icon name for the feature's row
 *   - orgFeature: only orgs with this org feature (company.data.features) get the row
 */
export interface SiteFeaturePage {
  key: string;
  label: string;
  hint?: string;
  default?: string;
}

export interface SiteFeatureEntry {
  value: string;
  label: string;
  description: string;
  enable: boolean;
  icon?: string;
  pages?: SiteFeaturePage[];
  onWithoutRow?: boolean;
  widget?: boolean;
  /** Shown only to orgs with this org feature (company.data.features). */
  orgFeature?: string;
}

/** The key of a feature's own page in a row's `pages`. */
export const MAIN_FEATURE_PAGE = 'main';

/** A feature's own page, for the features with only that one. */
const MAIN: SiteFeaturePage = { key: MAIN_FEATURE_PAGE, label: 'Page' };

const trimSlashes = (value: unknown): string =>
  String(value ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '');

/**
 * A Site Features row's pages by key, each the page's address without slashes at either end — only
 * the ones the row names. Rows saved before `pages` held `page` (the main page), `detailPage` (the
 * one-item page: the store's product, the marketplace's seller) and `morePages`; they are read the
 * the same; Studio writes a row in the current shape when it is saved.
 */
export const featureRowPages = (row: any): Record<string, string> => {
  if (!row || typeof row !== 'object') return {};
  const out: Record<string, string> = {};
  const put = (key: string, value: unknown) => {
    const address = trimSlashes(value);
    if (address && !out[key]) out[key] = address;
  };
  if (row.pages && typeof row.pages === 'object') for (const [key, value] of Object.entries(row.pages)) put(key, value);
  put(MAIN_FEATURE_PAGE, row.page);
  if (row.detailPage) put(row.feature === 'marketplace' ? 'seller' : 'product', row.detailPage);
  if (row.morePages && typeof row.morePages === 'object') for (const [key, value] of Object.entries(row.morePages)) put(key, value);
  return out;
};

/**
 * Where one of a feature's pages is: the row's address for it, else the catalogue's default (see
 * `pages` above). Empty when the feature has no page there (a main page with no default, unnamed).
 */
export const featurePageAddress = (row: any, feature: string, key: string = MAIN_FEATURE_PAGE): string => {
  const own = featureRowPages(row);
  const pages = getSiteFeatureList().find((f) => f.value === feature)?.pages || [];
  const main = own[MAIN_FEATURE_PAGE] || trimSlashes(pages.find((p) => p.key === MAIN_FEATURE_PAGE)?.default);
  if (key === MAIN_FEATURE_PAGE) return main;
  if (own[key]) return own[key];
  const under = trimSlashes(pages.find((p) => p.key === key)?.default);
  return main ? (under ? `${main}/${under}` : main) : '';
};

export const getSiteFeatureList = (): SiteFeatureEntry[] => {
  return [
    {
      value: 'blog',
      icon: 'Newspaper',
      pages: [
        { key: MAIN_FEATURE_PAGE, label: 'Blog page', hint: 'Every post is listed on this page.', default: 'blog' },
        { key: 'post', label: 'Post page', hint: 'One post shows on this page, at /page/post — links and the sitemap use it.' },
      ],
      label: 'Blog',
      description: 'Enable blog function on your site',
      enable: true,
    },
    {
      value: 'storefront',
      icon: 'ShoppingCart',
      pages: [
        { key: MAIN_FEATURE_PAGE, label: 'Store page', hint: 'Every product shows on this page.', default: 'store' },
        { key: 'product', label: 'Product page', hint: 'One product shows on this page, at /page/product — links, feeds and the sitemap use it.' },
        { key: 'category', label: 'Category page', hint: 'One category’s products show on this page, at /page/category; the page alone shows every category.', default: 'category' },
      ],
      label: 'Storefront',
      description: 'Catalog, product pages and checkout, on a page you name',
      enable: true,
    },
    {
      value: 'payment',
      icon: 'CreditCard',
      pages: [{ ...MAIN, default: 'pay' }],
      label: 'Payment',
      description: 'A page where a customer settles what is owed on an order',
      enable: true,
    },
    {
      value: 'ticket',
      icon: 'Ticket',
      pages: [{ ...MAIN, default: 'support' }],
      label: 'Support Tickets',
      description: 'Raise a ticket and look one up, on a page you name',
      enable: true,
    },
    {
      value: 'service-menu',
      icon: 'UtensilsCrossed',
      pages: [{ ...MAIN, default: 'services' }],
      label: 'Service Menu',
      description: 'Order from a service or food menu, on a page you name',
      enable: true,
    },
    {
      value: 'tables',
      icon: 'Table',
      pages: [{ ...MAIN, default: 'table' }],
      label: 'Tables',
      description: 'List a collection, one path per table',
      enable: true,
    },
    {
      value: 'forms',
      icon: 'LayoutList',
      pages: [{ ...MAIN, default: 'form' }],
      label: 'Forms',
      description: 'Allow users to create and host forms on your site',
      enable: false,
    },
    {
      value: 'affiliate-marketing',
      icon: 'Link2',
      pages: [MAIN],
      label: 'Affiliate Marketing',
      description: 'Enable affiliate marketing on your site',
      enable: false,
    },
    {
      value: 'live-chat',
      icon: 'MessageSquare',
      widget: true,
      label: 'Live Chat',
      description: 'Enable live chat on your site',
      enable: false,
    },
    {
      value: 'reservations',
      icon: 'CalendarCheck',
      pages: [{ ...MAIN, default: 'book' }],
      label: 'Reservations',
      description: 'Enable reservation system on your site',
      enable: false,
    },
    {
      value: 'community',
      icon: 'Users',
      pages: [{ ...MAIN, default: 'community' }],
      label: 'Community',
      description: 'A members-only community on your site: feed, stories, groups, meetups and messages',
      enable: false,
    },
    {
      value: 'audio-player',
      icon: 'Music',
      widget: true,
      label: 'Audio Player',
      description: 'Enable audio player on your site',
      enable: false,
    },
    {
      value: 'unsubscribe',
      icon: 'BellOff',
      pages: [{ ...MAIN, default: 'unsubscribe' }],
      label: 'Unsubscribe',
      description: 'Enable unsubscribe functionality on your site',
      enable: false,
    },
    {
      value: 'content-player',
      icon: 'BookOpen',
      pages: [{ ...MAIN, default: 'content-player' }],
      label: 'Content Player',
      description: 'Courses, applications, trainings and multi-page documents, taken page by page on a page you name',
      enable: false,
    },
    {
      value: 'gift-card',
      icon: 'Gift',
      pages: [{ ...MAIN, default: 'gift-card' }],
      label: 'Gift Cards',
      description: 'Check a gift card balance, on a page you name',
      enable: false,
    },
    {
      value: 'rental',
      icon: 'Package',
      pages: [{ ...MAIN, default: 'rental' }],
      label: 'Rentals',
      description: 'Equipment and items rented by the hour, day, week or month, on a page you name',
      enable: false,
    },
    {
      value: 'signin',
      icon: 'LogIn',
      pages: [{ ...MAIN, default: 'login' }],
      onWithoutRow: true,
      label: 'Sign-in',
      description: 'Customers sign in to their account, on a page you name (default /login)',
      enable: true,
    },
    {
      value: 'signup',
      icon: 'UserPlus',
      pages: [{ ...MAIN, default: 'register' }],
      onWithoutRow: true,
      label: 'Sign-up',
      description: 'Customers create an account, on a page you name (default /register)',
      enable: true,
    },
    // Only for orgs with the `marketplace` org feature (company.data.features); others never see it.
    {
      value: 'marketplace',
      icon: 'Store',
      pages: [
        { key: MAIN_FEATURE_PAGE, label: 'Marketplace page', hint: 'The marketplace home.', default: 'marketplace' },
        { key: 'seller', label: 'Seller details page', hint: 'One seller shows on this page, at /page/shop — their shop, products, bookings and rentals.' },
        { key: 'sellers', label: 'Sellers page', hint: 'Every seller shows on this page, with a search on the shop name.', default: 'sellers' },
      ],
      label: 'Marketplace',
      description: 'Your sellers: a marketplace home, a sellers page and each seller’s page',
      enable: false,
      orgFeature: 'marketplace',
    },
    {
      value: 'events',
      icon: 'CalendarDays',
      pages: [{ ...MAIN, default: 'events' }],
      label: 'Events',
      description: 'Your events, their tickets and ticket look-up, on a page you name',
      enable: false,
    },
  ];
};
