import PropTypes from 'prop-types';

// A price tag.
function MarketIcon({ width = 24, height = 24, className = '' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3h8l10 10-8 8L3 11V3zM7.5 7.5h.01" />
    </svg>
  );
}

MarketIcon.propTypes = { width: PropTypes.number, height: PropTypes.number, className: PropTypes.string };

export default MarketIcon;
