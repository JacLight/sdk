import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { DataType, ControlType } from '../../types';
import { AddressSchema } from '../crm/crm-address';
import { SharedAccountField } from '../_shared-account-fields';
import { BusinessLocationField } from '../_location-fields';
import { FileInfoSchema } from '../file-info';
import { SaleRateFields } from '../_sale-rate-fields';

// Order item schema - shared between products and rentals
const OrderItemSchema = {
  type: 'object',
  properties: {
    id: {
      type: 'string',
      description: 'Stable per-line identifier — unchanged across edits, used for fire/refire bookkeeping',
      readOnly: true,
    },
    sku: { type: 'string' },
    name: { type: 'string' },
    image: { type: 'string' },
    quantity: { type: 'number' },
    unitPrice: { type: 'number', description: 'Price per unit' },
    amount: { type: 'number', description: 'unitPrice * quantity' },
    discount: { type: 'number', description: 'Discount amount for this item' },
    deposit: {
      type: 'number',
      description: 'Deposit for this item (rentals only)',
    },
    depositWaived: {
      type: 'boolean',
      description: 'Deposit waived by discount',
    },
    categoryId: { type: 'string' },
    itemType: { type: 'string', enum: ['product', 'rental', 'fee', 'addon'] },
    parentSku: {
      type: 'string',
      description: 'Links fee/addon to parent item',
    },
    waived: { type: 'boolean' },
    // Options/variants selected by user
    options: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          value: { type: 'string' },
          // Attribute type (mirrors sf_attribute.type). `text`/`file` mark a
          // customer-supplied input rather than a preset choice.
          type: { type: 'string' },
          // Files uploaded for a `file`-type attribute (artwork, instructions).
          // Standard FileInfo objects — copied verbatim from the cart line.
          files: { type: 'array', items: FileInfoSchema() },
        },
      },
    },
    // Captured live-preview design for a customizable product (logo-on-shirt,
    // etc.). The UI composites the shopper's artwork onto the product mockup
    // (see sf_product.preview) and stores the result here so fulfillment has an
    // exact proof and a reproducible placement snapshot.
    design: {
      type: 'object',
      properties: {
        composites: {
          type: 'array',
          description: 'Rendered proof image(s), one per view — what fulfillment prints against.',
          items: FileInfoSchema(),
        },
        placements: {
          type: 'array',
          description: 'Snapshot of which uploaded file went where, independent of the product config at fulfillment time.',
          items: {
            type: 'object',
            properties: {
              view: { type: 'string' },
              attribute: { type: 'string' },
              file: FileInfoSchema(),
              x: { type: 'number' },
              y: { type: 'number' },
              width: { type: 'number' },
              height: { type: 'number' },
              rotation: { type: 'number' },
              fit: { type: 'string' },
            },
          },
        },
      },
    },
    // Warranty: the ID of each unit sold, typed at the sale (whatever the business uses —
    // serial, IMEI, own tag), and the coverage the server sets when the customer takes it.
    itemIds: {
      type: 'array',
      title: 'Item IDs',
      description: 'The ID of each unit sold on this line — whatever is typed. One per unit.',
      items: { type: 'string' },
    },
    warranty: {
      type: 'object',
      readOnly: true,
      description:
        "Set by the server when the customer takes the item (delivered or picked up): the product's warranty months at that moment, and the dates it runs.",
      properties: {
        months: { type: 'number' },
        start: { type: 'string', format: 'date-time' },
        end: { type: 'string', format: 'date-time' },
      },
    },
    // Rental-specific
    rentalId: { type: 'string', description: 'Reference to sf_rental record' },
    startDate: { type: 'string', format: 'date-time' },
    endDate: { type: 'string', format: 'date-time' },
    rentalPeriod: {
      type: 'string',
      enum: ['hourly', 'daily', 'weekly', 'monthly'],
    },
    duration: { type: 'number' },
    timezone: { type: 'string' },
    fulfillment: {
      type: 'object',
      description: 'Customer selected fulfillment method',
      properties: {
        type: { type: 'string', enum: ['pickup', 'delivery'] },
        address: {
          type: 'object',
          properties: {
            street1: { type: 'string' },
            street2: { type: 'string' },
            city: { type: 'string' },
            state: { type: 'string' },
            postalCode: { type: 'string' },
            country: { type: 'string' },
          },
        },
        instructions: { type: 'string' },
        fee: {
          type: 'number',
          description: 'Delivery fee (if delivery selected)',
        },
        feeWaived: {
          type: 'boolean',
          description: 'Delivery fee waived by discount',
        },
        scheduledDate: {
          type: 'string',
          format: 'date',
          description: 'Scheduled delivery/pickup date',
        },
        scheduledTime: {
          type: 'string',
          description: 'Scheduled delivery/pickup time slot',
        },
        distance: {
          type: 'number',
          description: 'Distance in miles (for delivery)',
        },
      },
    },
    return: {
      type: 'object',
      description: 'Customer selected return method',
      properties: {
        type: { type: 'string', enum: ['dropoff', 'pickup'] },
        address: {
          type: 'object',
          properties: {
            street1: { type: 'string' },
            street2: { type: 'string' },
            city: { type: 'string' },
            state: { type: 'string' },
            postalCode: { type: 'string' },
            country: { type: 'string' },
          },
        },
        instructions: { type: 'string' },
        fee: {
          type: 'number',
          description: 'Return pickup fee (if pickup selected)',
        },
        feeWaived: {
          type: 'boolean',
          description: 'Return fee waived by discount',
        },
        scheduledDate: {
          type: 'string',
          format: 'date',
          description: 'Scheduled return date',
        },
        scheduledTime: {
          type: 'string',
          description: 'Scheduled return time slot',
        },
        distance: {
          type: 'number',
          description: 'Distance in miles (for return pickup)',
        },
      },
    },
    fees: {
      type: 'array',
      description: 'Applied fees (mandatory + customer-selected optional)',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          amount: { type: 'number' },
          waived: { type: 'boolean' },
        },
      },
    },
    feesTotal: {
      type: 'number',
      description: 'Sum of all fees for this item (rentals only)',
    },
    lineTotal: {
      type: 'number',
      description:
        'amount + feesTotal (full cost including fees, rentals only)',
    },
    // ========== ITEM PROCESSING / FIRE TRACKING ==========
    addedAt: {
      type: 'string',
      format: 'date-time',
      description: 'When this line was added to the order',
      readOnly: true,
    },
    addedBy: {
      type: 'string',
      description: 'User/operator who added this line',
      readOnly: true,
    },
    course: {
      type: 'string',
      description: 'Course / grouping (appetizer, main, dessert, drinks, round-1)',
    },
    seat: {
      type: 'string',
      description: 'Seat / guest identifier within the order (for splits and per-guest tickets)',
    },
    specialInstructions: {
      type: 'string',
      description: 'Free-text instructions sent through to the processing station ticket',
    },
    suggestedWorkflowId: {
      type: 'string',
      description: 'Default workflow inherited from sf_product.workflow at add time. Operator can override at fire.',
      readOnly: true,
    },
    taskId: {
      type: 'string',
      description:
        'Task this line was fired into. Presence of this field IS what "sent" means. ' +
        'UI excludes items with taskId from the next fire request. Read task.data.* ' +
        'for status, dueDate, history, current stage. ' +
        'Reverse link: the Task carries `data.payload.items[]` (item snapshot) and ' +
        '`data.payload.itemRefs[]` ({ orderId, itemId }) — KDS reads from there without ' +
        'joining back to the order.',
      readOnly: true,
    },
    task: {
      type: 'object',
      description:
        'Live task snapshot injected at READ time (not stored). Populated when this item ' +
        'has a taskId — server resolves the linked Task and stage name in one call. UI ' +
        'renders item progression directly: stageName, status, dueDate, escalationTier.',
      readOnly: true,
      properties: {
        sk: { type: 'string' },
        stageId: { type: 'number' },
        stageName: { type: 'string' },
        status: { type: 'string' },
        state: { type: 'string' },
        dueDate: { type: 'string', format: 'date-time' },
        title: { type: 'string' },
        description: { type: 'string' },
        escalationTier: { type: 'number' },
        workflowId: { type: 'string' },
        workflowName: { type: 'string' },
      },
    },
  },
} as const;

export const SFOrderSchema = () => {
  return {
    type: 'object',
    properties: {
      ...SaleRateFields(),
      ...BusinessLocationField(),
      // Seat / table / bar-spot this tab is held at. Empty for retail / walk-up
      // / online orders. The picker filters service points to the order's
      // businessLocationId.
      servicePointId: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.service_point,
          value: 'name',
          label: 'displayName',
          filter: { 'data.businessLocationId': '{{businessLocationId}}' },
        },
      },
      // Free-form human-friendly handle for this order. Lets the operator
      // attach the order to whatever identifier they're using on the floor:
      // a section ("Outdoor patio"), a table ("T7"), a card-on-file
      // ("Card ****1234"), a party name ("Smith — 4"), a phone number, etc.
      // Independent of `servicePointId`/`customer` (which are FK refs) — the
      // alias is just a label for fast eyeball lookup on the floor or POS.
      alias: {
        type: 'string',
      },
      po: {
        type: 'string',
        title: 'Purchase Order',
        description: "The buyer's PO number, entered at checkout when paying later or asking for a quote.",
      },
      number: {
        type: 'string',
        unique: true,
        readOnly: true,
      },
      status: {
        type: 'string',
        enum: [
          'new',
          'awaiting-payment',
          'paid-partial',
          'paid',
          'confirmed',
          'processing',
          'shipped',
          'partially-shipped',
          'delivered',
          'partially-delivered',
          'completed',
          'failed',
          'returned',
          'refunded',
          'cancelled',
        ],
      },
      orderType: {
        type: 'string',
        enum: ['product', 'rental', 'domain', 'mixed'],
        default: 'product',
        description: 'Type of order: product only, rental only, or mixed',
      },
      name: {
        type: 'string',
      },
      // The sales channel the order came through — a channel id from the same
      // server registry products use (GET sales-channel/channels, via the
      // `getSalesChannels` dataSource function): website, pos, phone, whatsapp,
      // instagram, facebook, email, in_store, invoice, and the marketplaces.
      // Tracked by the server wherever it knows it (shop checkout → website,
      // POS → pos, invoice → invoice). A staff order carries the one picked, if
      // any. Set once: it may be filled in while empty, never changed after.
      channel: {
        type: 'string',
        'x-control': ControlType.selectMany,
        maxItems: 1,
        dataSource: { source: 'function', value: 'getSalesChannels' },
        description: 'Sales channel the order came through',
      },
      // Where the order came from — the campaign page hands its own utm over at
      // checkout and it is stamped here, so revenue by source is a group-by on
      // orders and survives the purge of `web_visit`.
      attribution: {
        type: 'object',
        hidden: true,
        properties: {
          source: { type: 'string' },
          medium: { type: 'string' },
          campaign: { type: 'string' },
          term: { type: 'string' },
          content: { type: 'string' },
          referrer: { type: 'string' },
          landingPage: { type: 'string' },
          at: { type: 'string', format: 'date-time' },
        },
      },

      email: {
        type: 'string',
      },
      phone: {
        type: 'string',
      },
      ...SharedAccountField(),
      currency: {
        type: 'string',
      },

      // ========== ORDER ITEMS ==========
      // ========== ORDER ITEMS ==========
      productItems: {
        type: 'array',
        description: 'Product items',
        hideLabel: true,
        displayStyle: 'table',
        items: OrderItemSchema,
      },
      rentalItems: {
        type: 'array',
        description: 'Rental items',
        items: OrderItemSchema,
      },
      // Rental IDs for mixed orders
      rentalIds: {
        type: 'array',
        description: 'References to sf_rental records for rental items',
        items: { type: 'string' },
      },

      // ========== RENTAL TOTALS ==========
      rentalSubtotal: {
        type: 'number',
        description: 'Rental items total (before discount)',
      },
      rentalDeposit: {
        type: 'number',
        description: 'Total deposit for all rental items',
      },
      rentalDiscount: {
        type: 'number',
        description: 'Total discount applied to rentals',
      },
      rentalTax: {
        type: 'number',
        description: 'Tax on rental items',
      },
      rentalDeliveryFee: {
        type: 'number',
        description: 'Delivery/drop-off fee for rentals',
      },
      rentalFees: {
        type: 'number',
        description: 'Total of additional fees (Cleaning, Insurance, etc.)',
      },
      rentalFeesList: {
        type: 'array',
        description: 'Itemized additional fees for display',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            amount: { type: 'number' },
            waived: { type: 'boolean' },
          },
        },
      },
      rentalTotal: {
        type: 'number',
        description:
          'Rental total (rentalSubtotal + rentalFees - rentalDiscount + rentalTax + rentalDeliveryFee)',
      },
      rentalCount: {
        type: 'number',
        description: 'Number of rental items',
      },

      // ========== PRODUCT TOTALS ==========
      productSubtotal: {
        type: 'number',
        description: 'Product items total (before discount)',
      },
      productDiscount: {
        type: 'number',
        description: 'Total discount applied to products',
      },
      productTax: {
        type: 'number',
        description: 'Tax on product items',
      },
      productShipping: {
        type: 'number',
        description: 'Shipping cost for products',
      },
      productTotal: {
        type: 'number',
        description:
          'Product total (productSubtotal - productDiscount + productTax + productShipping)',
      },
      productCount: {
        type: 'number',
        description: 'Number of product items',
      },

      // ========== COMBINED TOTALS ==========
      subtotal: {
        type: 'number',
        description: 'Combined subtotal (rentalSubtotal + productSubtotal)',
      },
      discount: {
        type: 'number',
        description: 'Combined discount (rentalDiscount + productDiscount)',
      },
      tax: {
        type: 'number',
        description: 'Combined tax (rentalTax + productTax)',
      },
      deposit: {
        type: 'number',
        description: 'Same as rentalDeposit',
      },
      amount: {
        type: 'number',
        description: 'Grand total (rentalTotal + productTotal + deposit)',
      },
      shippingMethod: {
        type: 'string',
      },
      depositStatus: {
        type: 'string',
        enum: [
          'pending',
          'held',
          'partially_refunded',
          'refunded',
          'forfeited',
          'waived',
        ],
      },
      depositWaived: {
        type: 'boolean',
        description: 'Whether deposit was waived by discount',
      },
      freeShipping: {
        type: 'boolean',
        description: 'Whether shipping was free by discount',
      },
      freeDelivery: {
        type: 'boolean',
        description: 'Rental delivery fee waived by discount',
      },
      freeReturnPickup: {
        type: 'boolean',
        description: 'Rental return pickup fee waived by discount',
      },
      feesWaived: {
        type: 'boolean',
        description: 'All fees waived by discount',
      },

      // Discount Details
      discounts: {
        type: 'array',
        description: 'All applied discounts',
        items: {
          type: 'object',
          properties: {
            code: { type: 'string' },
            name: { type: 'string' },
            amount: { type: 'number' },
            type: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
      discountCode: {
        type: 'string',
        description: 'Comma-separated discount codes (for display)',
      },
      affiliateCode: {
        type: 'string',
        description:
          'Affiliate code applied to this order (for display / tracking)',
      },
      affiliateVisitorKey: {
        type: 'string',
        description: 'Who placed the order (visitor id, or a hash of IP and browser) — converts the referral their affiliate-link click opened.',
        readOnly: true,
        hideIn: ['form'],
      },
      // Other
      commission: {
        type: 'number',
      },
      affiliate: {
        type: 'string',
      },
      remarks: {
        type: 'string',
      },
      ip: {
        type: 'string',
      },
      paymentRef: {
        type: 'string',
      },
      paymentGateway: {
        type: 'string',
      },
      invoiceNumber: {
        type: 'string',
        description: 'Invoice this order was created from (cross-ref)',
        readOnly: true,
      },
      amountPaid: {
        type: 'number',
        default: 0,
        readOnly: true,
      },
      payments: {
        type: 'array',
        readOnly: true,
        items: {
          type: 'object',
          properties: {
            amount: { type: 'number' },
            gateway: { type: 'string' },
            ref: { type: 'string' },
            method: { type: 'string' },
            date: { type: 'string' },
            transactionId: { type: 'string' },
          },
        },
      },

      // Every status move, appended by the server.
      statusHistory: {
        type: 'array',
        readOnly: true,
        hidden: true,
        items: {
          type: 'object',
          properties: {
            from: { type: 'string' },
            to: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
            note: { type: 'string' },
            by: {
              type: 'string',
              description: "Who moved it: the acting user's email or name, or 'system'",
            },
          },
        },
      },

      // Addresses
      shippingAddress: { ...AddressSchema() },
      billingAddress: { ...AddressSchema() },
      shippingInfo: {
        type: 'array',
        description: 'Shipments for this order (supports multiple shipments)',
        hideLabel: true,
        items: {
          type: 'object',
          properties: {
            shipmentId: {
              type: 'string',
              description: 'Provider shipment ID (e.g., EasyPost shp_xxx)',
            },
            carrier: {
              type: 'string',
              description: 'Carrier code (e.g., USPS, FEDEX, UPS)',
            },
            service: {
              type: 'string',
              description: 'Service name (e.g., Priority, Ground)',
            },
            tracker: {
              type: 'string',
              description: 'Tracking number',
            },
            trackingUrl: {
              type: 'string',
              description: 'Tracking URL',
            },
            rate: {
              type: 'string',
              description: 'Rate/service display name',
            },
            cost: {
              type: 'string',
              description: 'Shipping cost',
            },
            labelUrl: {
              type: 'string',
              description: 'Shipping label URL',
            },
            status: {
              type: 'string',
              enum: [
                'pending',
                'shipped',
                'in_transit',
                'delivered',
                'cancelled',
              ],
              description: 'Shipment status',
            },
            shippedAt: {
              type: 'string',
              format: 'date-time',
              description: 'When shipment was created',
            },
            estimatedDelivery: {
              type: 'string',
              description: 'Estimated delivery date',
            },

            // Live carrier state. Written by the tracking updates — either the
            // carrier's own webhook or an on-demand status check — and read by
            // the UI to show where a parcel actually is.
            trackingStatus: {
              type: 'string',
              description:
                "The carrier's own status verbatim (pre_transit, out_for_delivery, …). Finer-grained than `status` and used to detect a real change, so the same scan is never processed or emailed twice. Prefer `status` for display; read this only to show something `status` deliberately collapses, such as out-for-delivery.",
            },
            trackingStatusDetail: {
              type: 'string',
              description:
                'Carrier sentence for the latest scan — "Arrived at facility", "Left at front door". Display text; no fixed vocabulary.',
            },
            lastTrackedAt: {
              type: 'string',
              format: 'date-time',
              description: 'When the carrier was last heard from. Drives "Updated 4 minutes ago".',
            },
            deliveredAt: {
              type: 'string',
              format: 'date-time',
              description: 'When the parcel was delivered. Set once, on the transition — not re-stamped by later scans.',
            },
            parcel: {
              type: 'object',
              description: 'Primary parcel dimensions',
              properties: {
                length: { type: 'number' },
                width: { type: 'number' },
                height: { type: 'number' },
                weight: { type: 'number' },
              },
            },
            packing: {
              type: 'object',
              description: 'Bin-packing result — box breakdown for fulfillment',
              properties: {
                totalBoxes: {
                  type: 'number',
                  description:
                    'Total number of boxes/packages for this shipment',
                },
                boxes: {
                  type: 'array',
                  description: 'Detailed breakdown of each box',
                  items: {
                    type: 'object',
                    properties: {
                      boxIndex: {
                        type: 'number',
                        description: 'Box number (1-based)',
                      },
                      boxName: {
                        type: 'string',
                        description:
                          'Box/packaging name (e.g., "USPS Medium Flat Rate Box")',
                      },
                      dimensions: {
                        type: 'object',
                        properties: {
                          length: { type: 'number' },
                          width: { type: 'number' },
                          height: { type: 'number' },
                          dimensionUnit: { type: 'string', enum: ['in', 'cm'] },
                        },
                      },
                      weight: {
                        type: 'number',
                        description: 'Total weight of items in this box',
                      },
                      weightUnit: { type: 'string', enum: ['lb', 'kg'] },
                      itemCount: { type: 'number' },
                      dimensionsEstimated: { type: 'boolean' },
                      items: {
                        type: 'array',
                        description: 'Items packed in this box',
                        items: {
                          type: 'object',
                          properties: {
                            sku: { type: 'string' },
                            name: { type: 'string' },
                            quantity: { type: 'number' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            products: {
              type: 'array',
              description: 'Products in this shipment',
              items: {
                type: 'object',
                properties: {
                  sku: { type: 'string' },
                  name: { type: 'string' },
                  quantity: { type: 'number' },
                },
              },
            },
            manual: {
              type: 'boolean',
              description:
                'True if added manually (not via carrier integration)',
            },
          },
        },
      },
    },
  } as const;
};

const ms = SFOrderSchema();
export type SFOrderModel = FromSchema<typeof ms>;

registerCollection('Store Order', DataType.sf_order, SFOrderSchema());
