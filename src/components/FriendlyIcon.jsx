import PropTypes from 'prop-types';

// Two teams' shirts side by side.
function FriendlyIcon({ width = 24, height = 24, className = '' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 5 2 7.5 3.5 10 5 9v10h5V9l1.5 1L13 7.5 10 5 9 6H6z" />
      <path d="M15 5l-1.5 1M15 5l1 1h2l1-1 3 2.5-1.5 2.5L19 9v10h-6v-4" />
    </svg>
  );
}

FriendlyIcon.propTypes = { width: PropTypes.number, height: PropTypes.number, className: PropTypes.string };

export default FriendlyIcon;
