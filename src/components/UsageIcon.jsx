import PropTypes from 'prop-types';

function UsageIcon({ width = 24, height = 24, className = '' }) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Bar chart */}
      <line x1="4" y1="21" x2="20" y2="21" />
      <rect x="5" y="12" width="3" height="6" />
      <rect x="10.5" y="4" width="3" height="14" />
      <rect x="16" y="9" width="3" height="9" />
    </svg>
  );
}

UsageIcon.propTypes = {
  width: PropTypes.number,
  height: PropTypes.number,
  className: PropTypes.string,
};

export default UsageIcon;
