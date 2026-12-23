import React from 'react';
import { COUNTRIES, OTHER_EUROPE, isListedCountry } from '../constants/countries';

// Country dropdown. A saved value that is not in the list is kept as an extra option, never dropped.
const CountrySelect = ({ value, onChange, placeholder = '— Select country —', style, className = 'ui-select' }) => (
  <select className={className} value={value || ''} onChange={e => onChange(e.target.value)} style={style}>
    <option value="">{placeholder}</option>
    {value && !isListedCountry(value) && <option value={value}>{value}</option>}
    {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
    <optgroup label="Other Europe">
      {OTHER_EUROPE.map(c => <option key={c} value={c}>{c}</option>)}
    </optgroup>
  </select>
);

export default CountrySelect;
