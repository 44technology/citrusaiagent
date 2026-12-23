// Single source of truth for product/variety catalogue — used by
// OrderModal, AddShipmentModal, ShipmentDetailModal, GrowersPage.
export const PRODUCTS = {
  'Mandarin': ['Nadorcott', 'W Murcott', 'Clementines', 'Tango', 'Other'],
  'Orange':   ['Navel', 'Valencia', 'Maroc Late', 'Blood Orange', 'Cara Cara', 'Other'],
  'Lemon':    ['Eureka', 'Lisbon', 'Meyer', 'Other'],
  'Lime':     ['Persian', 'Key Lime', 'Kaffir', 'Other'],
  'Grape':    ['Sweet Globe', 'M. Beauty', 'Allison', 'Candy Snap', 'Sugar Crisp', 'Sable', 'Timco', 'Autumn Crisp', 'Other'],
  'Tomato':   ['Plum', 'Cherry', 'Grape Tomato', 'Beefsteak', 'Round', 'Vine (TOV)', 'Campari', 'Cocktail', 'Heirloom', 'Other'],
  'Avocado':  ['Hass', 'Fuerte', 'Bacon', 'Zutano', 'Pinkerton', 'Reed', 'Ettinger', 'Lamb Hass', 'Other'],
  'Courgette': ['Green', 'Yellow', 'Light Green', 'Round Courgette', 'Other'],
  'Watermelon': ['Seedless', 'Seeded', 'Mini (Personal)', 'Yellow Flesh', 'Crimson Sweet', 'Sugar Baby', 'Other'],
};

// Variety names are unique across products (except "Other"), so a variety identifies its product.
export const getProductForVariety = (variety) => {
  if (!variety || variety === 'Other') return '';
  for (const [product, varieties] of Object.entries(PRODUCTS)) if (varieties.includes(variety)) return product;
  return '';
};

// Options for a variety dropdown: the selected product's varieties (all varieties if none chosen).
// A saved value that is not in the list (older data) is kept as an extra option, never dropped.
export const varietyOptions = (product, current) => {
  const base = product && PRODUCTS[product] ? PRODUCTS[product] : ALL_VARIETIES;
  return current && !base.includes(current) ? [current, ...base] : base;
};

// Flat, de-duplicated list of every variety (single "Other")
export const ALL_VARIETIES = [...new Set(Object.values(PRODUCTS).flat())];

// Standard box weights — a container can mix several of these.
// 4.5 / 5 / 8.2 / 9 KG are the usual table-grape cartons (8.2 KG = 18 lb);
// 10–18 KG are the citrus boxes.
export const PACK_OPTIONS = ['4.5 KG', '5 KG', '8.2 KG', '9 KG', '10 KG', '15 KG', '16 KG', '17 KG', '18 KG'];
