-- ==========================================
-- STORES MASTER SEED FILE (SAFE / RE-RUNNABLE)
-- Uses UPSERT on unique store name
-- ==========================================
-- RULES:
-- category must be one of:
-- grocery, dining, gas, travel, drugstore, transit, other
-- network_rule: null | mastercard_only | visa_only | amex_only
-- ==========================================

insert into stores (
  name,
  category,
  category_override,
  accepts_visa,
  accepts_mastercard,
  accepts_amex,
  network_rule
) values

-- ======================
-- GROCERY
-- ======================
(
  'Real Canadian Superstore',
  'grocery',
  null,
  true,
  true,
  false,
  null
),
(
  'Walmart',
  'other',
  'grocery',
  true,
  true,
  false,
  null
),
(
  'Safeway',
  'grocery',
  null,
  true,
  true,
  false,
  null
),
(
  'Save-On-Foods',
  'grocery',
  null,
  true,
  true,
  false,
  null
),
(
  'No Frills',
  'grocery',
  null,
  true,
  true,
  false,
  null
),
(
  'Sobeys',
  'grocery',
  null,
  true,
  true,
  false,
  null
),

-- ======================
-- WHOLESALE
-- ======================
(
  'Costco',
  'other',
  null,
  false,
  true,
  false,
  'mastercard_only'
),
(
  'Costco Gas',
  'gas',
  null,
  false,
  true,
  false,
  'mastercard_only'
),

-- ======================
-- DINING
-- ======================
(
  'McDonalds',
  'dining',
  null,
  true,
  true,
  true,
  null
),
(
  'Tim Hortons',
  'dining',
  null,
  true,
  true,
  true,
  null
),
(
  'Starbucks',
  'dining',
  null,
  true,
  true,
  true,
  null
),
(
  'Subway',
  'dining',
  null,
  true,
  true,
  true,
  null
),
(
  'KFC',
  'dining',
  null,
  true,
  true,
  true,
  null
),
(
  'Burger King',
  'dining',
  null,
  true,
  true,
  true,
  null
),

-- ======================
-- GAS
-- ======================
(
  'Shell',
  'gas',
  null,
  true,
  true,
  true,
  null
),
(
  'Esso',
  'gas',
  null,
  true,
  true,
  true,
  null
),
(
  'Petro-Canada',
  'gas',
  null,
  true,
  true,
  true,
  null
),
(
  'Co-op Gas',
  'gas',
  null,
  true,
  true,
  true,
  null
),

-- ======================
-- DRUGSTORE
-- ======================
(
  'Shoppers Drug Mart',
  'drugstore',
  null,
  true,
  true,
  true,
  null
),
(
  'London Drugs',
  'drugstore',
  null,
  true,
  true,
  true,
  null
),

-- ======================
-- TRANSIT / RIDESHARE
-- ======================
(
  'Uber',
  'transit',
  null,
  true,
  true,
  true,
  null
),
(
  'Lyft',
  'transit',
  null,
  true,
  true,
  true,
  null
),

-- ======================
-- TRAVEL
-- ======================
(
  'Air Canada',
  'travel',
  null,
  true,
  true,
  true,
  null
),
(
  'WestJet',
  'travel',
  null,
  true,
  true,
  true,
  null
),

-- ======================
-- OTHER / RETAIL
-- ======================
(
  'Amazon',
  'other',
  null,
  true,
  true,
  true,
  null
),
(
  'Best Buy',
  'other',
  null,
  true,
  true,
  true,
  null
),
(
  'Apple',
  'other',
  null,
  true,
  true,
  true,
  null
),
(
  'Canadian Tire',
  'other',
  null,
  true,
  true,
  true,
  null
),
(
  'Home Depot',
  'other',
  null,
  true,
  true,
  true,
  null
),
(
  'IKEA',
  'other',
  null,
  true,
  true,
  true,
  null
)

on conflict (name) do update set
  category = excluded.category,
  category_override = excluded.category_override,
  accepts_visa = excluded.accepts_visa,
  accepts_mastercard = excluded.accepts_mastercard,
  accepts_amex = excluded.accepts_amex,
  network_rule = excluded.network_rule;
