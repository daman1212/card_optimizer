-- ==========================================
-- CREDIT CARD MASTER SEED FILE
-- ==========================================
-- RULE:
-- 1. Add ALL new cards here
-- 2. Never insert cards manually in Supabase UI
-- 3. Always include network + reward_type
-- 4. Cashback rates MUST be decimals (0.02 = 2%)
-- ==========================================

insert into cards (
  name,
  issuer,
  network,
  reward_type,
  point_value,
  rate_grocery,
  rate_dining,
  rate_gas,
  rate_travel,
  rate_drugstore,
  rate_transit,
  rate_other,
  annual_fee,
  notes
) values

-- ======================
-- TEST / SAMPLE CARD
-- ======================
(
  'TEST CARD – DELETE LATER',
  'Test Bank',
  'visa',
  'cashback',
  null,
  0.02,
  0.01,
  0.01,
  0.00,
  0.00,
  0.00,
  0.005,
  0,
  'This is a test card'
),
-- ======================
-- REAL STARTER CARDS (10)
-- ======================

(
  'Amex Cobalt',
  'American Express',
  'amex',
  'points',
  0.01,
  5,
  5,
  0,
  2,
  0,
  0,
  1,
  155,
  '5x grocery/dining, 2x travel, 1x other (starter)'
),

(
  'Amex SimplyCash Preferred',
  'American Express',
  'amex',
  'cashback',
  null,
  0.02,
  0.02,
  0.02,
  0.02,
  0.02,
  0.02,
  0.02,
  119.88,
  'Flat 2% cashback (starter)'
),

(
  'Rogers World Elite Mastercard',
  'Rogers',
  'mastercard',
  'cashback',
  null,
  0.015,
  0.015,
  0.015,
  0.015,
  0.015,
  0.015,
  0.015,
  0,
  'Flat 1.5% cashback (starter)'
),

(
  'Tangerine Money-Back Mastercard',
  'Tangerine',
  'mastercard',
  'cashback',
  null,
  0.02,
  0.02,
  0.02,
  0.02,
  0.02,
  0.02,
  0.005,
  0,
  '2% categories, 0.5% other (starter)'
),

(
  'TD Cash Back Visa Infinite',
  'TD',
  'visa',
  'cashback',
  null,
  0.03,
  0.01,
  0.03,
  0.01,
  0.01,
  0.01,
  0.01,
  139,
  '3% groceries & gas (starter)'
),

(
  'BMO CashBack World Elite Mastercard',
  'BMO',
  'mastercard',
  'cashback',
  null,
  0.05,
  0.03,
  0.03,
  0.01,
  0.01,
  0.01,
  0.01,
  120,
  'Higher grocery/dining/gas (starter)'
),

(
  'CIBC Aventura Visa Infinite',
  'CIBC',
  'visa',
  'points',
  0.01,
  2,
  2,
  2,
  2,
  1,
  1,
  1,
  139,
  'Travel points (starter)'
),

(
  'RBC Avion Visa Infinite',
  'RBC',
  'visa',
  'points',
  0.01,
  1,
  1,
  1,
  2,
  1,
  1,
  1,
  120,
  'Travel points (starter)'
),

(
  'PC Financial World Elite Mastercard',
  'PC Financial',
  'mastercard',
  'points',
  0.01,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  0,
  'PC Optimum style (starter)'
),

(
  'Capital One Costco Mastercard',
  'Capital One',
  'mastercard',
  'cashback',
  null,
  0.01,
  0.01,
  0.03,
  0.01,
  0.01,
  0.01,
  0.01,
  0,
  'Good for Costco gas (starter)'
)


on conflict (name) do update set
  issuer = excluded.issuer,
  network = excluded.network,
  reward_type = excluded.reward_type,
  point_value = excluded.point_value,
  rate_grocery = excluded.rate_grocery,
  rate_dining = excluded.rate_dining,
  rate_gas = excluded.rate_gas,
  rate_travel = excluded.rate_travel,
  rate_drugstore = excluded.rate_drugstore,
  rate_transit = excluded.rate_transit,
  rate_other = excluded.rate_other,
  annual_fee = excluded.annual_fee,
  notes = excluded.notes;
