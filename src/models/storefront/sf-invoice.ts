import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { DataType, ControlType } from '../../types';
import { AddressSchema } from '../crm/crm-address';
import { FileInfoSchema } from '../file-info';
import { SharedAccountField } from '../_shared-account-fields';
import { BusinessLocationField } from '../_location-fields';
import { SaleRateFields } from '../_sale-rate-fields';

export const SFInvoiceSchema = () => {
  return {
    type: 'object',
    properties: {
      ...SaleRateFields(),
      // --- Invoice Identity ---
      // Given by the server when the invoice is created, the same way as an order's.
      number: {
        type: 'string',
        unique: true,
        readOnly: true,
        group: 'number',
      },
      po: {
        type: 'string',
        title: 'Purchase Order',
        group: 'number',
      },
      ...SharedAccountField(),
      // What this invoice came from — e.g. `[{ datatype: 'lead', id }]` for a
      // proposal quoted from a lead — the same shape a message's context uses.
      context: {
        type: 'array',
        hidden: true,
        items: {
          type: 'object',
          properties: {
            datatype: { type: 'string' },
            id: { type: 'string' },
            name: { type: 'string' },
          },
        },
      },
      currency: {
        type: 'string',
        group: 'number',
      },
      ...BusinessLocationField(),

      // --- Customer ---
      billTo: {
        type: 'string',
        title: 'Customer',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.customer,
          value: 'username',
          label: ['username', 'email'],
        },
        group: 'customer',
      },
      customerName: {
        type: 'string',
        title: 'Customer Name',
        group: 'customer',
      },
      customerEmail: {
        type: 'string',
        format: 'email',
        title: 'Customer Email',
        group: 'customer',
      },
      customerPhone: {
        type: 'string',
        title: 'Customer Phone',
        group: 'customer',
      },

      // --- Addresses ---
      billingAddress: {
        ...AddressSchema(),
        title: 'Billing Address',
        collapsible: true,
        group: 'address',
      },
      shippingAddress: {
        ...AddressSchema(),
        title: 'Shipping Address',
        collapsible: true,
        group: 'address',
      },
      shipTo: {
        type: 'string',
        title: 'Ship To (Customer)',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.customer,
          value: 'username',
          label: ['username', 'email'],
        },
        group: 'address',
      },

      // --- Dates ---
      invoiceDate: {
        type: 'string',
        format: 'date',
        default: '{{fn:new Date().toISOString().slice(0, 10)}}',
        group: 'date',
      },
      dueDate: {
        type: 'string',
        format: 'date',
        // A plain YYYY-MM-DD: a locale date ("5/15/2026") cannot be read back reliably (overdue checks, sorting).
        default: '{{fn:new Date().toISOString().slice(0, 10)}}',
        group: 'date',
      },
      paymentDate: {
        type: 'string',
        format: 'date-time',
        group: 'date',
        readOnly: true,
      },
      sentDate: {
        type: 'string',
        format: 'date-time',
        readOnly: true,
        group: 'date',
      },
      sentTo: {
        type: 'array',
        items: { type: 'string' },
        readOnly: true,
        group: 'date',
      },

      // --- Line Items ---
      products: {
        type: 'array',
        collapsible: true,
        showIndex: true,
        dataSource: {
          source: 'collection',
          collection: DataType.sf_product,
        },
        'x-control': ControlType.table,
        operations: ['pick', 'add', 'remove'],
        items: {
          type: 'object',
          showIndex: true,
          properties: {
            sk: { type: 'string', hideIn: ['table'] },
            sku: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string', hideIn: ['table'] },
            // Carried over from the product when the line is picked. Public
            // URL — the emailed invoice renders it beside the description.
            image: { type: 'string', hideIn: ['table'] },
            // Options/variants chosen on the line, same shape as the order's.
            // Shown as chips on the invoice; kept off the picker table.
            options: {
              type: 'array',
              hideIn: ['table'],
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  value: { type: 'string' },
                  // Attribute type (mirrors sf_attribute.type).
                  type: { type: 'string' },
                  files: { type: 'array', items: FileInfoSchema() },
                },
              },
            },
            price: { type: 'number', readOnly: true },
            // A catalogue line (sku) is priced by the server as the invoice's customer while the
            // invoice is a draft or quote: price list, then benefits. The price before that, and
            // what set it (e.g. the price list's name).
            originalPrice: { type: 'number', readOnly: true, hideIn: ['table'] },
            priceRule: { type: 'string', readOnly: true, hideIn: ['table'] },
            // Staff set this line's price by hand: the server keeps it and leaves the line out of
            // price lists, benefits and discount codes.
            priceOverride: { type: 'boolean', hideIn: ['table'] },
            quantity: {
              type: 'number',
              editable: true,
              default: 1,
              styleClass: 'w-16 text-right',
            },
            discount: {
              type: 'number',
              editable: true,
              default: 0,
              styleClass: 'w-32 text-right',
            },
            amount: {
              type: 'number',
              format: 'currency',
              readOnly: true,
              fn: '((rowData.quantity || 1) * (rowData.price || 0)) - (rowData.discount || 0)',
            },
          },
        },
      },

      // --- Totals ---
      itemCount: {
        type: 'number',
        readOnly: true,
        group: 'subTotal',
      },
      subTotal: {
        type: 'string',
        group: 'subTotal',
        readOnly: true,
        fn: 'data.products.reduce((acc, item) => acc + (item.amount || 0), 0)',
        format: 'currency',
      },
      // The invoice's discounts in total (the sum of `discounts`, capped at the subtotal). Sent
      // alone on a write, it is read as a staff discount of that amount.
      discount: {
        type: 'string',
        group: 'discount',
        format: 'currency',
      },
      discountCode: {
        type: 'string',
        group: 'discount',
      },
      // A discount staff give by hand: an amount or a percent of what is left after the other
      // discounts, with the reason. The server turns it into a `discounts` row.
      staffDiscount: {
        type: 'object',
        group: 'discount',
        properties: {
          amount: { type: 'number' },
          percent: { type: 'number' },
          reason: { type: 'string' },
        },
      },
      // Every discount on the invoice, worked out by the server while it is a draft or quote, the
      // way checkout does: automatic promotions, the code, the staff discount. `discount` is their total.
      discounts: {
        type: 'array',
        readOnly: true,
        group: 'discount',
        items: {
          type: 'object',
          properties: {
            discountId: { type: 'string' },
            code: { type: 'string' },
            name: { type: 'string' },
            amount: { type: 'number' },
            type: { type: 'string' },
            percent: { type: 'number' },
            reason: { type: 'string' },
            by: { type: 'string' },
          },
        },
      },
      tax: {
        type: 'string',
        group: 'discount',
        format: 'currency',
      },
      // Delivery: its charge is added to the total on its own (codes and promotions never take it
      // down), as an order's shipping is. From the option the customer picked at checkout (a quote
      // they asked for), or one staff picked from the shop's delivery options, or typed by hand.
      shipping: {
        type: 'number',
        title: 'Delivery',
        group: 'shipping',
        format: 'currency',
      },
      // How it ships, in the words the customer saw (e.g. "UPS 2nd Day Air", "Collect in person").
      shippingMethod: {
        type: 'string',
        title: 'Delivery method',
        group: 'shipping',
      },
      // The delivery option it came from (the shop's shipping options, `shippingOptions[].id`); none when typed by hand.
      shippingChoice: {
        type: 'string',
        group: 'shipping',
        hideIn: ['table'],
      },
      // How long it takes, as the option says it (e.g. "2-3 business days").
      shippingEta: {
        type: 'string',
        title: 'Delivery time',
        group: 'shipping',
      },
      total: {
        type: 'string',
        group: 'payment',
        readOnly: true,
        fn: 'parseFloat(data.products.reduce((acc, item) => acc + (item.amount || 0), 0) || 0) + parseFloat(data.tax || 0) - parseFloat(data.discount || 0) + parseFloat(data.shipping || 0)',
        format: 'currency',
      },

      // --- Payment ---
      paymentRef: {
        type: 'string',
        title: 'Payment Reference',
        group: 'payment',
      },
      paymentGateway: {
        type: 'string',
        title: 'Payment Gateway',
        description: 'Selected payment gateway for online payment',
        group: 'payment',
      },
      enableOnlinePayment: {
        type: 'boolean',
        default: false,
        title: 'Enable Online Payment',
        description: 'Allow customer to pay online via Stripe/PayPal',
        group: 'payment',
      },
      paymentLink: {
        type: 'string',
        format: 'uri',
        title: 'Payment Link',
        readOnly: true,
        description: 'URL where customer can pay this invoice online',
        group: 'payment',
      },
      amountPaid: {
        type: 'number',
        default: 0,
        readOnly: true,
        title: 'Amount Paid',
        group: 'payment',
      },
      payments: {
        type: 'array',
        readOnly: true,
        title: 'Payment History',
        items: {
          type: 'object',
          properties: {
            amount: { type: 'number' },
            gateway: { type: 'string' },
            ref: { type: 'string' },
            method: { type: 'string' },
            date: { type: 'string', format: 'date-time' as const },
            transactionId: { type: 'string' },
          },
        },
        group: 'payment',
      },
      refunds: {
        type: 'array',
        readOnly: true,
        title: 'Refund History',
        items: {
          type: 'object',
          properties: {
            amount: { type: 'number' },
            reason: { type: 'string' },
            date: { type: 'string', format: 'date-time' as const },
            refundedBy: { type: 'string' },
            refundId: { type: 'string' },
            gateway: { type: 'string' },
          },
        },
        group: 'payment',
      },
      totalRefunded: {
        type: 'number',
        default: 0,
        readOnly: true,
        title: 'Total Refunded',
        group: 'payment',
      },
      paymentMethods: {
        type: 'array',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        group: 'payment',
        dataSource: {
          source: 'collection',
          collection: DataType.config,
          value: 'name',
          label: ['name', 'from'],
          filter: { 'data.type': 'payment' },
        },
      },

      // --- Delivery ---
      template: {
        type: 'array',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        dataSource: {
          source: 'collection',
          collection: DataType.messagetemplate,
          value: 'name',
          label: ['name', 'from'],
        },
        items: {
          type: 'string',
        },
        group: 'template',
      },
      delivery: {
        type: 'array',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        group: 'template',
        dataSource: {
          source: 'json',
          json: ['Email', 'SMS', 'WhatsApp'].map(item => ({
            value: item,
            label: item,
          })),
        },
      },

      // --- Status & Notes ---
      // What the document is: an offer (`quote`), an agreed bill (`invoice`), or an offer the
      // customer turned down (`rejected`). A quote the customer accepts becomes an invoice.
      // Older records have no stage: read it with invoiceStage().
      stage: {
        type: 'string',
        enum: ['quote', 'invoice', 'rejected'],
        title: 'Stage',
        group: 'status',
      },
      // Money only: `draft` not issued (every quote), `due` issued and unpaid, then paid-partial,
      // paid, overpaid, overdue, refunded, cancelled. Sending is not a status: it is sentDate,
      // sentTo and sentChannels, so sending again changes nothing here. `new`, `sent`, `quote`
      // and `declined` are only on older records: read them with invoiceMoneyStatus().
      status: {
        type: 'string',
        enum: ['draft', 'due', 'paid', 'paid-partial', 'overpaid', 'overdue', 'refunded', 'cancelled', 'new', 'sent', 'quote', 'declined'],
        default: 'draft',
        group: 'status',
      },
      validUntil: {
        type: 'string',
        format: 'date',
        title: 'Quote Valid Until',
        description: 'After this date the quote can no longer be accepted',
        group: 'status',
      },
      acceptedAt: {
        type: 'string',
        format: 'date-time',
        title: 'Accepted At',
        readOnly: true,
        group: 'status',
      },
      acceptedBy: {
        type: 'string',
        title: 'Accepted By',
        description: 'The name the customer signed with',
        readOnly: true,
        group: 'status',
      },
      acceptanceNote: {
        type: 'string',
        title: 'Acceptance Note',
        readOnly: true,
        group: 'status',
      },
      declinedAt: {
        type: 'string',
        format: 'date-time',
        title: 'Declined At',
        readOnly: true,
        group: 'status',
      },
      declineReason: {
        type: 'string',
        title: 'Decline Reason',
        readOnly: true,
        group: 'status',
      },
      // A quote the customer asked for from the shop's cart (site setting storefront.quoteRequests).
      origin: {
        type: 'string',
        enum: ['staff', 'quote_request'],
        title: 'Made by',
        description: '`quote_request`: the customer asked for it from the cart on the site',
        readOnly: true,
        group: 'status',
      },
      requestNote: {
        type: 'string',
        title: 'Customer request note',
        description: 'What the customer wrote when asking for the quote',
        readOnly: true,
        group: 'status',
      },
      requestCartId: {
        type: 'string',
        title: 'Cart the quote was asked from',
        readOnly: true,
        group: 'status',
      },
      // Extending a quote moves validUntil by the business's extension days (setting `quotes`),
      // up to its number of extensions.
      extensions: {
        type: 'number',
        title: 'Times extended',
        readOnly: true,
        group: 'status',
      },
      extendedAt: {
        type: 'string',
        format: 'date-time',
        title: 'Last extended at',
        readOnly: true,
        group: 'status',
      },
      orderNumber: {
        type: 'string',
        title: 'Order Number',
        description: 'Order created from this invoice (cross-ref)',
        readOnly: true,
        group: 'status',
      },
      remarks: {
        type: 'string',
        title: 'Customer-Facing Notes',
        description: 'Shown on the invoice to the customer',
        'x-control-variant': 'textarea',
        group: 'status',
      },
      internalNotes: {
        type: 'string',
        title: 'Internal Notes',
        description: 'Not visible to customer',
        'x-control-variant': 'textarea',
        group: 'status',
      },
    },
    required: ['number'],
  } as const;
};

const is = SFInvoiceSchema();
export type SFInvoiceModel = FromSchema<typeof is>;
registerCollection('Store Invoice', DataType.sf_invoice, SFInvoiceSchema());

// --- Stage and money status, read the same way by the server and every screen ---

export const INVOICE_STAGES = ['quote', 'invoice', 'rejected'] as const;
export type InvoiceStage = (typeof INVOICE_STAGES)[number];

/** Issued and not settled: what the customer owes (`sent` is the older word for `due`). */
export const INVOICE_OWED_STATUSES = ['due', 'paid-partial', 'overdue', 'sent'];

/** Older records kept the stage and the sending in the status. */
const STAGE_FROM_OLD_STATUS: Record<string, InvoiceStage> = { quote: 'quote', declined: 'rejected' };
const MONEY_FROM_OLD_STATUS: Record<string, string> = { '': 'draft', new: 'draft', quote: 'draft', declined: 'draft', sent: 'due' };

const invoiceDataOf = (invoice: any): any => (invoice && typeof invoice === 'object' && invoice.data && typeof invoice.data === 'object' ? invoice.data : invoice) || {};

/** What the document is: quote, invoice or rejected. Takes the record or its data. */
export function invoiceStage(invoice: any): InvoiceStage {
  const d = invoiceDataOf(invoice);
  const stage = String(d.stage || '').toLowerCase();
  if ((INVOICE_STAGES as readonly string[]).includes(stage)) return stage as InvoiceStage;
  return STAGE_FROM_OLD_STATUS[String(d.status || '').toLowerCase()] || 'invoice';
}

/** The money status (draft, due, paid-partial, paid, overpaid, overdue, refunded, cancelled). Takes the record or its data. */
export function invoiceMoneyStatus(invoice: any): string {
  const status = String(invoiceDataOf(invoice).status || '').toLowerCase();
  return MONEY_FROM_OLD_STATUS[status] ?? (status === 'canceled' ? 'cancelled' : status);
}

/** A quote still waiting for the customer's answer. */
export function invoiceIsOpenQuote(invoice: any): boolean {
  return invoiceStage(invoice) === 'quote';
}

/**
 * A database filter for records at these stages, older records (no stage) included.
 * `prefix`: where the invoice's fields sit in the stored record (`data.`).
 */
export function invoiceStageQuery(stages: InvoiceStage | InvoiceStage[], prefix = 'data.'): any {
  const want = (Array.isArray(stages) ? stages : [stages]).filter((s) => (INVOICE_STAGES as readonly string[]).includes(s));
  const oldFor = (s: InvoiceStage) => Object.keys(STAGE_FROM_OLD_STATUS).filter((k) => STAGE_FROM_OLD_STATUS[k] === s);
  const oldStatus = want.includes('invoice')
    ? { $nin: INVOICE_STAGES.filter((s) => !want.includes(s)).flatMap(oldFor) }
    : { $in: want.flatMap(oldFor) };
  return {
    $or: [
      { [`${prefix}stage`]: { $in: want } },
      { [`${prefix}stage`]: { $in: [null, ''] }, [`${prefix}status`]: oldStatus },
    ],
  };
}

/** A database filter for these money statuses, older words included (`due` also finds `sent`). */
export function invoiceMoneyStatusQuery(statuses: string[], prefix = 'data.'): any {
  const old = Object.keys(MONEY_FROM_OLD_STATUS).filter((k) => k && statuses.includes(MONEY_FROM_OLD_STATUS[k]));
  const all: any[] = Array.from(new Set(statuses.concat(old, statuses.includes('cancelled') ? ['canceled'] : [])));
  if (statuses.includes('draft')) all.push(null); // no status at all: never issued
  return { [`${prefix}status`]: { $in: all } };
}
