import PropTypes from 'prop-types';

/** A group of players with a download arrow. */
function TeamExportIcon({ width = 24, height = 24, className = '' }) {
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
      <circle cx="9" cy="7" r="3.5" />
      <path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 3 1" />
      <path d="M15 4a3.5 3.5 0 0 1 0 6" />
      <line x1="18" y1="13" x2="18" y2="20" />
      <polyline points="15 17 18 20 21 17" />
    </svg>
  );
}

TeamExportIcon.propTypes = {
  width: PropTypes.number,
  height: PropTypes.number,
  className: PropTypes.string,
};

export default TeamExportIcon;
