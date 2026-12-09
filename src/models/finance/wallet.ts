import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { DataType } from '../../types';

export const WalletSchema = () => {
  return {
    type: 'object',
    properties: {
      // Status
      status: {
        type: 'string',
        enum: ['active', 'frozen', 'suspended', 'closed'],
        default: 'active',
        group: 'status',
      },
      currency: {
        type: 'string',
        group: 'status',
      },

      // Balances
      balance: {
        type: 'number',
        default: 0,
        description: 'Earnings balance — the only balance that can be paid out',
        group: 'balance',
      },
      pendingBalance: {
        type: 'number',
        default: 0,
        description: 'Pending balance (clearing period)',
        group: 'balance',
      },
      heldBalance: {
        type: 'number',
        default: 0,
        description: 'Held balance (disputes, deposits)',
        group: 'balance',
      },
      reservedBalance: {
        type: 'number',
        default: 0,
        description: 'Reserved for pending payouts',
        group: 'balance',
      },

      // The customer's store balances, beside the earnings `balance`. Spent on purchases
      // only (points can also become a gift card) — never paid out or withdrawn.
      storeCredit: {
        type: 'number',
        default: 0,
        minimum: 0,
        description: 'Store credit (money, in the wallet currency). Spent on purchases only; never paid out.',
        group: 'customer-balance',
      },
      rewardPoints: {
        type: 'integer',
        default: 0,
        minimum: 0,
        description: 'Reward points. Spent on purchases or converted to a gift card; never paid out.',
        group: 'customer-balance',
      },

      // Lifetime Stats
      lifetimeCredits: {
        type: 'number',
        default: 0,
        description: 'Total money received',
        group: 'lifetime',
      },
      lifetimeDebits: {
        type: 'number',
        default: 0,
        description: 'Total money withdrawn/paid out',
        group: 'lifetime',
      },
      lifetimeFees: {
        type: 'number',
        default: 0,
        description: 'Total fees paid',
        group: 'lifetime',
      },

      // Earnings Breakdown (for agents/affiliates)
      earnings: {
        type: 'object',
        title: 'Earnings Breakdown',
        collapsible: true,
        properties: {
          base: {
            type: 'number',
            default: 0,
            description: 'Base earnings',
            group: 'earnings',
          },
          tips: {
            type: 'number',
            default: 0,
            group: 'earnings',
          },
          bonuses: {
            type: 'number',
            default: 0,
            group: 'earnings',
          },
          commissions: {
            type: 'number',
            default: 0,
            group: 'commissions',
          },
          referrals: {
            type: 'number',
            default: 0,
            group: 'commissions',
          },
          adjustments: {
            type: 'number',
            default: 0,
            description: 'Manual adjustments (+/-)',
          },
        },
      },

      // Payout Info
      payouts: {
        type: 'object',
        title: 'Payout Summary',
        collapsible: true,
        properties: {
          totalPayouts: {
            type: 'number',
            default: 0,
            group: 'payout-total',
          },
          totalPayoutCount: {
            type: 'number',
            default: 0,
            group: 'payout-total',
          },
          lastPayoutAmount: {
            type: 'number',
            group: 'last-payout',
          },
          lastPayoutDate: {
            type: 'string',
            format: 'date-time',
            group: 'last-payout',
          },
          nextScheduledPayout: {
            type: 'string',
            format: 'date-time',
          },
        },
      },

      // Limits
      limits: {
        type: 'object',
        title: 'Limits',
        collapsible: true,
        properties: {
          minimumPayout: {
            type: 'number',
            description: 'Minimum balance for payout',
            group: 'limits',
          },
          maximumPayout: {
            type: 'number',
            description: 'Maximum single payout',
            group: 'limits',
          },
          dailyLimit: {
            type: 'number',
            description: 'Daily withdrawal limit',
            group: 'daily',
          },
          dailyUsed: {
            type: 'number',
            default: 0,
            group: 'daily',
          },
          weeklyLimit: {
            type: 'number',
            description: 'Weekly withdrawal limit',
            group: 'weekly',
          },
          weeklyUsed: {
            type: 'number',
            default: 0,
            group: 'weekly',
          },
        },
      },

      // Payout Settings (how owner wants to be paid)
      payoutSettings: {
        type: 'object',
        title: 'Payout Settings',
        collapsible: true,
        properties: {
          frequency: {
            type: 'string',
            enum: [
              'instant',
              'daily',
              'weekly',
              'biweekly',
              'monthly',
              'manual',
            ],
            default: 'weekly',
            group: 'payout-config',
          },
          defaultMethodId: {
            type: 'string',
            description:
              'ID of the payout method used when a request does not name one',
            group: 'payout-config',
          },
          minPayout: {
            type: 'number',
            description:
              "The owner's own minimum payout. Raises the platform floor for this wallet; it never lowers it.",
            group: 'payout-config',
          },
        },
      },

      // Multiple Payout Methods
      // Where this wallet's money goes. Payout destinations belong to the
      // wallet, not to the app that collected them, so every product paying the
      // same owner uses the same list.
      payoutMethods: {
        type: 'array',
        title: 'Payout Methods',
        description:
          'Payout destinations for this wallet. Added through any client door (e.g. Stowbo host settings); ' +
          'the finance module validates the rail, encrypts bank numbers and decides what may be read back.',
        collapsible: true,
        items: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'Unique identifier for this payout method',
              group: 'method',
            },
            type: {
              type: 'string',
              enum: [
                'bank',
                'paypal',
                'venmo',
                'cashapp',
                'debit_card',
                'check',
                'wire',
                'crypto',
              ],
              description:
                'Only the rails with a registered payout executor can actually be sent to — today bank (ACH) and paypal. ' +
                'The others are legacy values kept so existing records still validate.',
              group: 'method',
            },
            label: {
              type: 'string',
              description:
                'User-friendly label (e.g., "Chase Checking", "Personal PayPal")',
              group: 'method',
            },
            isDefault: {
              type: 'boolean',
              exclusive: true,
              default: false,
              group: 'method',
            },
            status: {
              type: 'string',
              enum: ['pending', 'verified', 'failed', 'disabled'],
              default: 'pending',
              group: 'status',
            },
            // Bank Account Details
            bank: {
              type: 'object',
              properties: {
                bankName: { type: 'string', group: 'bank' },
                accountType: {
                  type: 'string',
                  enum: ['checking', 'savings'],
                  group: 'bank',
                },
                // Encrypted at rest (AES-256-GCM, `enc:v1:` envelope) the moment
                // they are written, and never returned by a client API — the
                // ACH file builder is the only reader. Values stored before
                // encryption existed are plain and still readable.
                routingNumber: {
                  type: 'string',
                  writeOnly: true,
                  description:
                    'Encrypted at rest. Write-only — never returned to a client.',
                  group: 'routing',
                },
                accountNumber: {
                  type: 'string',
                  writeOnly: true,
                  description:
                    'Encrypted at rest. Write-only — never returned to a client.',
                  group: 'routing',
                },
                accountNumberLast4: {
                  type: 'string',
                  maxLength: 4,
                  description: 'Last 4 digits — the only readable part',
                  group: 'routing',
                },
                accountHolderName: { type: 'string' },
                accountHolderType: {
                  type: 'string',
                  enum: ['individual', 'business'],
                },
              },
            },
            // Debit Card Details
            debitCard: {
              type: 'object',
              properties: {
                cardBrand: {
                  type: 'string',
                  enum: ['visa', 'mastercard', 'discover', 'amex'],
                  group: 'card',
                },
                last4: { type: 'string', maxLength: 4, group: 'card' },
                expirationMonth: { type: 'number', minimum: 1, maximum: 12 },
                expirationYear: { type: 'number' },
                cardholderName: { type: 'string' },
                token: {
                  type: 'string',
                  description:
                    'Tokenized card reference from payment processor',
                },
              },
            },
            // PayPal Details
            paypal: {
              type: 'object',
              properties: {
                email: { type: 'string', format: 'email' },
                payerId: {
                  type: 'string',
                  description: 'PayPal payer ID if connected',
                },
              },
            },
            // Venmo Details
            venmo: {
              type: 'object',
              properties: {
                handle: { type: 'string', description: '@username' },
                phoneNumber: { type: 'string' },
                userId: {
                  type: 'string',
                  description: 'Venmo user ID if connected',
                },
              },
            },
            // Cash App Details
            cashapp: {
              type: 'object',
              properties: {
                cashtag: { type: 'string', description: '$cashtag' },
                phoneNumber: { type: 'string' },
              },
            },
            // Crypto Wallet
            crypto: {
              type: 'object',
              properties: {
                currency: {
                  type: 'string',
                  enum: ['BTC', 'ETH', 'USDC', 'USDT'],
                  group: 'crypto',
                },
                address: { type: 'string', group: 'crypto' },
                network: {
                  type: 'string',
                  description: 'e.g., mainnet, polygon, etc.',
                },
              },
            },
            // Verification
            verifiedAt: {
              type: 'string',
              format: 'date-time',
            },
            verificationMethod: {
              type: 'string',
              enum: [
                'micro_deposits',
                'instant_verification',
                'manual',
                'plaid',
                'stripe',
              ],
            },
            // Metadata
            addedAt: {
              type: 'string',
              format: 'date-time',
            },
            lastUsedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
      },

      // Holds (money held for specific reasons)
      holds: {
        type: 'array',
        title: 'Active Holds',
        collapsible: true,
        items: {
          type: 'object',
          properties: {
            reason: {
              type: 'string',
              enum: [
                'dispute',
                'chargeback',
                'security',
                'deposit',
                'pending_review',
                // A seller's share of a sale or booking, held until the refund window passes.
                'sale',
                'other',
              ],
              group: 'hold',
            },
            amount: {
              type: 'number',
              group: 'hold',
            },
            reference: {
              type: 'string',
              description: 'Related job, order, dispute ID',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            expiresAt: {
              type: 'string',
              format: 'date-time',
            },
            notes: {
              type: 'string',
            },
          },
        },
      },

      // Transaction History (recent - full history via query)
      recentTransactions: {
        type: 'array',
        title: 'Recent Transactions',
        collapsible: true,
        readOnly: true,
        maxItems: 20,
        items: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: ['credit', 'debit', 'hold', 'release', 'adjustment'],
              group: 'txn',
            },
            category: {
              type: 'string',
              enum: [
                'earning',
                'tip',
                'bonus',
                'commission',
                'referral',
                'payout',
                'fee',
                'refund',
                'chargeback',
                'adjustment',
                'deposit_hold',
                'deposit_release',
              ],
              group: 'txn',
            },
            amount: {
              type: 'number',
              group: 'txn',
            },
            balanceAfter: {
              type: 'number',
            },
            reference: {
              type: 'string',
              description: 'Job ID, payout ID, etc.',
            },
            description: {
              type: 'string',
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
      },

      // Flags
      flags: {
        type: 'array',
        title: 'Flags',
        collapsible: true,
        items: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: [
                'fraud_risk',
                'chargeback_history',
                'high_volume',
                'verification_needed',
                'other',
              ],
              group: 'flag',
            },
            severity: {
              type: 'string',
              enum: ['low', 'medium', 'high'],
              group: 'flag',
            },
            description: {
              type: 'string',
            },
            addedAt: {
              type: 'string',
              format: 'date-time',
            },
            addedBy: {
              type: 'string',
            },
          },
        },
      },

      // Freeze Info
      freezeInfo: {
        type: 'object',
        title: 'Freeze Information',
        collapsible: true,
        properties: {
          frozenAt: {
            type: 'string',
            format: 'date-time',
          },
          frozenBy: {
            type: 'string',
          },
          reason: {
            type: 'string',
          },
          unfreezeAt: {
            type: 'string',
            format: 'date-time',
            description: 'Scheduled unfreeze date',
          },
        },
      },

      // Notes
      internalNotes: {
        type: 'string',
        'x-control-variant': 'textarea',
        title: 'Internal Notes',
      },
    },
    required: [],
  } as const;
};

const sc = WalletSchema();
export type WalletModel = FromSchema<typeof sc>;

registerCollection('Wallet', DataType.wallet, WalletSchema());

