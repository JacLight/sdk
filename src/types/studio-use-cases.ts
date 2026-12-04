/**
 * Studio use-case layouts: the apps a kind of business works in every day, put first in the
 * Studio sidebar (the way the phone app's device layouts pick a device's tools). A business
 * picks one in Configuration › Studio layout and can add or take away apps; the choice is
 * kept on its base setting as `studioLayout` ({ useCase, items }). Nothing is hidden: every
 * other app stays in the sidebar under "More apps", and role menu access still decides who
 * can open what.
 *
 * An item is `<sidebar group name>/<item name>` as the Studio sidebar declares them
 * (`crm/reservations`), not a role menu path — several screens share one app path.
 * Keys never change once published; add use cases and items, do not rename them.
 */
export interface StudioUseCase {
  id: string;
  title: string;
  description: string;
  items: string[];
}

export const STUDIO_USE_CASES: StudioUseCase[] = [
  {
    id: 'field_service',
    title: 'Home & field services',
    description: 'Jobs booked at the customer’s address, technicians on the way, quotes, invoices, memberships and follow-ups.',
    items: ['crm/reservations', 'crm/calendar', 'crm/customers-benefits', 'storefront/invoice', 'storefront/subscription', 'storefront/pricing', 'crm/communications-center', 'crm/broadcast', 'ai-automation/workflow', 'approot/inbox'],
  },
  {
    id: 'appointments',
    title: 'Appointments (salon, clinic, studio)',
    description: 'Bookings and the calendar, clients, memberships and packages, gift cards, reminders and messages.',
    items: ['crm/reservations', 'crm/calendar', 'crm/customers-benefits', 'storefront/subscription', 'storefront/invoice', 'storefront/gift-card', 'crm/crm-form', 'crm/communications-center', 'crm/broadcast'],
  },
  {
    id: 'online_store',
    title: 'Online store',
    description: 'Products, orders, stock, shipping, discounts, abandoned carts, returns and where you sell.',
    items: ['storefront/product', 'storefront/order', 'storefront/inventory', 'storefront/shipping', 'storefront/discount', 'storefront/cart', 'storefront/return', 'storefront/sales-channel', 'crm/customers-benefits', 'crm/ads'],
  },
  {
    id: 'sales_crm',
    title: 'Sales & CRM',
    description: 'Leads and pipelines, customers, calls, email and texts, forms, campaigns and automations.',
    items: ['crm/leads', 'crm/customers-benefits', 'crm/communications-center', 'crm/broadcast', 'crm/crm-form', 'crm/calendar', 'crm/tickets', 'ai-automation/automation', 'ai-automation/workflow', 'approot/inbox'],
  },
  {
    id: 'support_desk',
    title: 'Customer support',
    description: 'Live chat, the inbox, tickets, who is on the website, and the AI employees that answer.',
    items: ['crm/chat', 'approot/inbox', 'crm/tickets', 'crm/communications-center', 'crm/customer-activity', 'ai-automation/ai-employees', 'crm/chat-designer'],
  },
  {
    id: 'website_content',
    title: 'Website & content',
    description: 'Pages, the site, posts and courses, files, forms and what visitors sent, navigation and translation.',
    items: ['build-studio/saved', 'build-studio/new-page', 'dam/site', 'dam/content-studio', 'dam/responses', 'dam/navigation', 'dam/document', 'crm/crm-form', 'dam/translation'],
  },
  {
    id: 'events',
    title: 'Events',
    description: 'Events and sessions, ticket types and sales, check-ins, speakers and exhibitors, and messages to attendees.',
    items: ['events-management/events', 'events-management/sessions', 'events-management/ticket-types', 'events-management/tickets', 'events-management/bookings', 'events-management/checkins', 'events-management/speakers', 'crm/broadcast', 'crm/communications-center'],
  },
];

export const studioUseCase = (id?: string | null): StudioUseCase | undefined => STUDIO_USE_CASES.find((u) => u.id === id);
