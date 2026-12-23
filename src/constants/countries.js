// Origin / destination countries offered in forms. First list = the business's own list (as given);
// "Other Europe" is added because European ports (e.g. Rotterdam) are in those countries — remove any you don't need.
export const COUNTRIES = [
  'Argentina', 'Denmark', 'Sweden', 'Norway', 'England', 'USA', 'Canada', 'Morocco',
  'Peru', 'South Africa', 'Uruguay', 'Australia', 'Egypt', 'Turkey', 'Chile',
];
export const OTHER_EUROPE = ['Netherlands', 'Germany', 'Belgium', 'France', 'Spain', 'Italy', 'Portugal', 'Greece', 'Poland'];
export const ALL_COUNTRIES = [...COUNTRIES, ...OTHER_EUROPE];
export const isListedCountry = (c) => ALL_COUNTRIES.includes(c);
