import PropTypes from 'prop-types';

// A ranking podium.
function NationalIcon({ width = 24, height = 24, className = '' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21V8h6v13M3 21v-8h6M15 21v-5h6v5M2 21h20M12 2v3" />
    </svg>
  );
}

NationalIcon.propTypes = { width: PropTypes.number, height: PropTypes.number, className: PropTypes.string };

export default NationalIcon;
