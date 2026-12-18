export default function FilterDropdown({ value, onChange, options, allLabel = 'All', ariaLabel = 'Filter' }) {
  return (
    <select
      className="filter-select"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
    >
      {allLabel && <option value="">{allLabel}</option>}
      {options.map((opt) => {
        const optVal = typeof opt === 'string' ? opt : opt.value;
        const optLabel = typeof opt === 'string' ? opt : opt.label;
        return (
          <option key={optVal} value={optVal}>
            {optLabel}
          </option>
        );
      })}
    </select>
  );
}
