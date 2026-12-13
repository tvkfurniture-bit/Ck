import { describe, expect, it } from 'vitest';
import {
  APP_ROUTE_ROLES,
  buildUpiDeepLink,
  buildWhatsAppOrderUrl,
  ROLE_DEFAULT_HOME
} from '../frontend/src/config/appConfig';
import {
  computeCartTotalsPreview,
  computeRecipeCostPreview,
  convertInventoryUnit,
  parseCsvText,
  round2,
  sanitizeCsvCell
} from '../frontend/src/services/apiClient';
import type { CartItem, MenuItem } from '../frontend/src/types/domain';

describe('Cloud Kitchen 360° — Deterministic Costing & Financial Suite', () => {
  it('rounds currency deterministically to 2 decimal places', () => {
    expect(round2(10.005)).toBe(10.01);
    expect(round2(123.454)).toBe(123.45);
    expect(round2(Number.NaN)).toBe(0);
  });

  it('converts kitchen inventory units deterministically and rejects incompatible units', () => {
    expect(convertInventoryUnit(2.5, 'kg', 'g')).toBe(2500);
    expect(convertInventoryUnit(500, 'g', 'kg')).toBe(0.5);
    expect(convertInventoryUnit(1.2, 'l', 'ml')).toBe(1200);
    expect(() => convertInventoryUnit(10, 'g', 'pcs')).toThrow();
  });

  it('calculates standardized recipe cost with yield & prep loss accurately', () => {
    const res = computeRecipeCostPreview(
      [
        { qty_required: 0.25, unit: 'kg', base_unit: 'g', avg_unit_cost: 0.3 }, // 250g * 0.3 = 75
        { qty_required: 1, unit: 'pcs', base_unit: 'pcs', avg_unit_cost: 15 } // 15
      ],
      1,
      10, // 10% loss => effective yield = 0.9 => 90 / 0.9 = 100
      250
    );
    expect(res.rawBatchCost).toBe(90);
    expect(res.effectiveYield).toBeCloseTo(0.9, 4);
    expect(res.perPortionCost).toBe(100);
    expect(res.foodCostPct).toBe(40);
    expect(res.contributionMargin).toBe(150);
  });

  it('calculates cart totals, 25% loyalty redemption cap, GST, and free delivery threshold', () => {
    const sampleDish: MenuItem = {
      item_id: 'ITM_1',
      sku: 'SKU-1',
      name: 'Paneer Bowl',
      category: 'Bowls',
      diet_type: 'VEG',
      description: '',
      image_url: '',
      selling_price: 200,
      tax_rate_pct: 5,
      hsn_sac: '996331',
      prep_time_mins: 15,
      is_available: true,
      is_featured: false,
      modifiers: [{ name: 'Extra Paneer', price: 50 }]
    };

    const cart: CartItem[] = [
      { item: sampleDish, qty: 2, selectedModifiers: [{ name: 'Extra Paneer', price: 50 }] }
    ];
    // Subtotal = (200 + 50) * 2 = 500
    // Coupon = 100 => afterCoupon = 400
    // Max loyalty = 25% of 400 = 100 pts (even if user asks for 200)
    // Taxable = 500 - 200 = 300 => 5% GST = 15
    // Subtotal 500 >= 399 => Delivery Fee = 0
    // Grand Total = 300 + 15 + 0 = 315
    const totals = computeCartTotalsPreview(
      cart,
      { delivery_fee_inr: 30, free_delivery_above_inr: 399 },
      100,
      200,
      500,
      'DELIVERY'
    );

    expect(totals.subtotal).toBe(500);
    expect(totals.loyaltyPointsUsed).toBe(100);
    expect(totals.totalDiscount).toBe(200);
    expect(totals.taxAmount).toBe(15);
    expect(totals.deliveryFee).toBe(0);
    expect(totals.grandTotal).toBe(315);
  });

  it('applies delivery fee when order subtotal is below free delivery threshold', () => {
    const sampleDish: MenuItem = {
      item_id: 'ITM_2',
      sku: 'SKU-2',
      name: 'Masala Chai',
      category: 'Beverages',
      diet_type: 'VEG',
      description: '',
      image_url: '',
      selling_price: 100,
      tax_rate_pct: 5,
      hsn_sac: '996331',
      prep_time_mins: 5,
      is_available: true,
      is_featured: false,
      modifiers: []
    };
    const totals = computeCartTotalsPreview(
      [{ item: sampleDish, qty: 1, selectedModifiers: [] }],
      { delivery_fee_inr: 30, free_delivery_above_inr: 399 },
      0,
      0,
      0,
      'DELIVERY'
    );
    expect(totals.deliveryFee).toBe(30);
    expect(totals.grandTotal).toBe(135);
  });
});

describe('Cloud Kitchen 360° — Security, CSV & Free Integration Builders', () => {
  it('neutralizes CSV/Sheet formula injection payloads', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe("'=CMD(\"calc\")".replace(/(.+)/, '"$1"').replace(/""/g, '""'));
    expect(sanitizeCsvCell('+SUM(A1:A2)')).toBe("'+SUM(A1:A2)");
    expect(sanitizeCsvCell('@IMPORTXML')).toBe("'@IMPORTXML");
    expect(sanitizeCsvCell('Paneer Tikka')).toBe('Paneer Tikka');
  });

  it('parses Swiggy/Zomato CSV rows cleanly with quoted commas', () => {
    const csv = [
      'channel,external_order_id,customer_name,customer_phone,item_sku_or_name,qty',
      'SWIGGY,SWG-1001,"Sharma, R.",9876543210,Paneer Bowl,2'
    ].join('\n');
    const parsed = parseCsvText(csv);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].channel).toBe('SWIGGY');
    expect(parsed[0].customer_name).toBe('Sharma, R.');
    expect(parsed[0].qty).toBe('2');
  });

  it('builds zero-fee UPI deep links and structured WhatsApp wa.me links', () => {
    const upi = buildUpiDeepLink('kitchen@okicici', 'Cloud Kitchen 360', 250.5, 'Order101');
    expect(upi.startsWith('upi://pay?')).toBe(true);
    expect(upi).toContain('pa=kitchen%40okicici');
    expect(upi).toContain('am=250.50');

    const wa = buildWhatsAppOrderUrl(
      '9876543210',
      [],
      'Ananya',
      450,
      'PICKUP'
    );
    expect(wa.startsWith('https://wa.me/919876543210?text=')).toBe(true);
  });

  it('enforces strict RBAC boundaries across all application routes', () => {
    // Customers must never be permitted on any /app/* ERP route
    Object.entries(APP_ROUTE_ROLES).forEach(([route, roles]) => {
      expect(roles).not.toContain('CUSTOMER');
      if (route === '/app/owner') {
        expect(roles).toEqual(['OWNER']);
      }
    });

    // Chef KDS must not access Finance or Admin
    expect(APP_ROUTE_ROLES['/app/finance']).not.toContain('CHEF_KDS');
    expect(APP_ROUTE_ROLES['/app/admin']).not.toContain('CHEF_KDS');

    // Every role has a valid default landing page
    expect(ROLE_DEFAULT_HOME.OWNER).toBe('/app/owner');
    expect(ROLE_DEFAULT_HOME.CHEF_KDS).toBe('/app/kds');
    expect(ROLE_DEFAULT_HOME.CUSTOMER).toBe('/account');
  });
});
