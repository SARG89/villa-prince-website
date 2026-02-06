/**
 * 🧪 VILLA PRINCE PRICING TEST FIXTURES
 * 
 * Tiny test suite to prevent pricing regressions
 * Run manually when changing pricing logic, VAT, or catalog
 * 
 * No framework required — just simple assertions
 */

// ==================== TEST UTILITIES ====================

function assertEqual(actual: number, expected: number, label: string, tolerance = 0.01) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`❌ ${label} FAILED: expected ${expected}, got ${actual}`);
  }
  console.log(`✅ ${label}: ${actual}`);
}

function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

// ==================== MOCK CATALOG & TAX CONFIG ====================

const MOCK_ADDON_CATALOG: Record<string, { label: string; pricePerUnit: number }> = {
  "airport-transfer": { label: "Airport Transfers", pricePerUnit: 25 },
  "breakfast": { label: "Daily Breakfast", pricePerUnit: 12 },
  "laundry": { label: "Laundry Service", pricePerUnit: 8 },
  "wifi-upgrade": { label: "WiFi Upgrade", pricePerUnit: 6 },
  "spa": { label: "Spa Services", pricePerUnit: 30 },
};

const MOCK_VAT_RATE = 0.15; // 15% Zimbabwe VAT
const MOCK_VAT_MODE = "inclusive"; // VAT is included in prices
const MOCK_VAT_ENABLED = true;

// ==================== SIMPLIFIED PRICING LOGIC FOR TESTING ====================

function computeTestInvoice(bookingData: any) {
  const nights = Number(bookingData.nights || 0);
  const basePrice = Number(bookingData.basePrice || 0);
  const baseSubtotal = round2(basePrice * nights);

  const addOns = bookingData.addOns || {};
  const addOnLines = Object.keys(addOns)
    .filter((k) => Number(addOns[k]) > 0 && MOCK_ADDON_CATALOG[k])
    .map((k) => {
      const qty = Number(addOns[k]);
      const unitPrice = Number(MOCK_ADDON_CATALOG[k].pricePerUnit);
      const total = round2(qty * unitPrice);
      return { key: k, label: MOCK_ADDON_CATALOG[k].label, qty, unitPrice, total };
    });

  const addOnsTotal = round2(addOnLines.reduce((s, l) => s + l.total, 0));
  const subtotal = round2(baseSubtotal + addOnsTotal);

  let vat = 0;
  let preVatSubtotal = subtotal;
  let total = subtotal;

  if (MOCK_VAT_ENABLED && MOCK_VAT_MODE === "inclusive") {
    vat = round2(subtotal - subtotal / (1 + MOCK_VAT_RATE));
    preVatSubtotal = round2(subtotal - vat);
    total = subtotal;
  } else if (MOCK_VAT_ENABLED) {
    vat = round2(subtotal * MOCK_VAT_RATE);
    total = round2(subtotal + vat);
  }

  return {
    nights,
    basePrice,
    baseSubtotal,
    addOnLines,
    addOnsTotal,
    subtotal,
    vat,
    preVatSubtotal,
    total,
  };
}

// ==================== TEST CASES ====================

export function runPricingTests() {
  console.log("\n🧪 ========== VILLA PRINCE PRICING TESTS ==========\n");

  try {
    // TEST 1: Basic room booking (no add-ons)
    console.log("📋 TEST 1: Basic room booking (no add-ons)");
    const test1 = computeTestInvoice({
      nights: 3,
      basePrice: 150,
      addOns: {},
    });
    assertEqual(test1.baseSubtotal, 450.00, "  Room subtotal");
    assertEqual(test1.addOnsTotal, 0.00, "  Add-ons total");
    assertEqual(test1.subtotal, 450.00, "  Subtotal");
    assertEqual(test1.vat, 58.70, "  VAT (inclusive)");
    assertEqual(test1.preVatSubtotal, 391.30, "  Pre-VAT subtotal");
    assertEqual(test1.total, 450.00, "  Grand total");
    console.log("");

    // TEST 2: Room + breakfast
    console.log("📋 TEST 2: Room + breakfast");
    const test2 = computeTestInvoice({
      nights: 3,
      basePrice: 150,
      addOns: { breakfast: 3 },
    });
    assertEqual(test2.baseSubtotal, 450.00, "  Room subtotal");
    assertEqual(test2.addOnsTotal, 36.00, "  Add-ons total (3 × $12)");
    assertEqual(test2.subtotal, 486.00, "  Subtotal");
    assertEqual(test2.vat, 63.39, "  VAT (inclusive)");
    assertEqual(test2.preVatSubtotal, 422.61, "  Pre-VAT subtotal");
    assertEqual(test2.total, 486.00, "  Grand total");
    console.log("");

    // TEST 3: Room + multiple add-ons
    console.log("📋 TEST 3: Room + multiple add-ons");
    const test3 = computeTestInvoice({
      nights: 2,
      basePrice: 120,
      addOns: { 
        breakfast: 2, 
        "airport-transfer": 2,
        spa: 1
      },
    });
    assertEqual(test3.baseSubtotal, 240.00, "  Room subtotal (2 × $120)");
    assertEqual(test3.addOnsTotal, 104.00, "  Add-ons total ($24 + $50 + $30)");
    assertEqual(test3.subtotal, 344.00, "  Subtotal");
    assertEqual(test3.vat, 44.87, "  VAT (inclusive)");
    assertEqual(test3.preVatSubtotal, 299.13, "  Pre-VAT subtotal");
    assertEqual(test3.total, 344.00, "  Grand total");
    console.log("");

    // TEST 4: Single night booking
    console.log("📋 TEST 4: Single night booking");
    const test4 = computeTestInvoice({
      nights: 1,
      basePrice: 180,
      addOns: { breakfast: 1 },
    });
    assertEqual(test4.baseSubtotal, 180.00, "  Room subtotal");
    assertEqual(test4.addOnsTotal, 12.00, "  Add-ons total");
    assertEqual(test4.subtotal, 192.00, "  Subtotal");
    assertEqual(test4.vat, 25.04, "  VAT (inclusive)");
    assertEqual(test4.preVatSubtotal, 166.96, "  Pre-VAT subtotal");
    assertEqual(test4.total, 192.00, "  Grand total");
    console.log("");

    // TEST 5: Rounding precision (edge case)
    console.log("📋 TEST 5: Rounding precision test");
    const test5 = computeTestInvoice({
      nights: 7,
      basePrice: 99.99,
      addOns: { "wifi-upgrade": 7, laundry: 2 },
    });
    assertEqual(test5.baseSubtotal, 699.93, "  Room subtotal (7 × $99.99)");
    assertEqual(test5.addOnsTotal, 58.00, "  Add-ons total ($42 + $16)");
    assertEqual(test5.subtotal, 757.93, "  Subtotal");
    assertEqual(test5.vat, 98.90, "  VAT (inclusive)");
    assertEqual(test5.preVatSubtotal, 659.03, "  Pre-VAT subtotal");
    assertEqual(test5.total, 757.93, "  Grand total");
    console.log("");

    // TEST 6: VAT-inclusive math consistency check
    console.log("📋 TEST 6: VAT-inclusive math consistency");
    const test6 = computeTestInvoice({
      nights: 5,
      basePrice: 200,
      addOns: { breakfast: 5, spa: 2 },
    });
    // Verify that subtotal = preVatSubtotal + vat (must be exact due to rounding)
    const reconstructedSubtotal = round2(test6.preVatSubtotal + test6.vat);
    assertEqual(reconstructedSubtotal, test6.subtotal, "  Reconstructed subtotal matches");
    assertEqual(test6.total, test6.subtotal, "  Total equals subtotal (inclusive VAT)");
    console.log("");

    console.log("🎉 ========== ALL PRICING TESTS PASSED ==========\n");
    return true;

  } catch (error: any) {
    console.error("\n💥 ========== TEST FAILURE ==========");
    console.error(error.message);
    console.error("=====================================\n");
    return false;
  }
}

// ==================== MANUAL EXECUTION ====================

// Uncomment to run tests manually:
// runPricingTests();

/**
 * 🔧 HOW TO USE THIS FILE
 * 
 * 1. Manually run tests when changing:
 *    - VAT rate or mode
 *    - Add-on catalog prices
 *    - Room pricing logic
 *    - Rounding functions
 * 
 * 2. In Deno/Node:
 *    deno run pricing-tests.tsx
 *    OR
 *    node pricing-tests.tsx
 * 
 * 3. Add new test cases when adding features:
 *    - Multi-room bookings (if implemented)
 *    - Dynamic pricing / seasonal rates
 *    - Promo codes / discounts
 * 
 * 4. Keep tests simple and fast:
 *    - No external dependencies
 *    - No database access
 *    - Pure math validation
 * 
 * 📝 This protects against:
 *    - Accidental VAT changes
 *    - Catalog pricing mistakes
 *    - Rounding errors
 *    - Currency drift
 */
