import { useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import StadiumIcon from './StadiumIcon';
import ScoutingIcon from './ScoutingIcon';
import InternationalsIcon from './InternationalsIcon';
import ExportIcon from './ExportIcon';
import TeamExportIcon from './TeamExportIcon';
import PrematchIcon from './PrematchIcon';
import FriendlyIcon from './FriendlyIcon';
import NationalIcon from './NationalIcon';
import UsageIcon from './UsageIcon';
import MarketIcon from './MarketIcon';
import { useBRTools } from '../hooks/useBRTools';
import { useIsAdmin } from '../hooks/useIsAdmin';

/** A tool with `items` opens a sub menu instead of going straight to a page. */
const TOOLS = [
  { label: 'Stadium Calculator', icon: StadiumIcon, to: '/stadium-calculator' },
  { label: 'Scouting', icon: ScoutingIcon, to: '/scouting' },
  { label: 'Market Sales', icon: MarketIcon, to: '/market-sales' },
  { label: 'Internationals', icon: InternationalsIcon, to: '/internationals' },
  { label: 'Team Export', icon: TeamExportIcon, to: '/team-export' },
  { label: 'Match Export', icon: ExportIcon, to: '/export' },
  { label: 'Pre-Match Report', icon: PrematchIcon, to: '/prematch' },
  {
    label: 'Friendly Comps',
    icon: FriendlyIcon,
    items: [['/friendly-comps/results', 'Results'], ['/friendly-comps/create', 'Create fixtures']],
  },
  {
    label: 'National',
    icon: NationalIcon,
    items: [['/national/rankings', 'Rankings'], ['/national/results', 'Results']],
  },
];

const BUTTON = 'block p-2 hover:bg-gray-100 rounded-lg transition-colors';
const POPUP = 'absolute left-1/2 transform -translate-x-1/2 mt-2 rounded-lg shadow-lg z-10 whitespace-nowrap';

function Tool({ label, icon: Icon, to, items, open, onToggle }) {
  const [hover, setHover] = useState(false);
  const picture = <Icon width={32} height={32} className="text-gray-600 hover:text-gray-900" />;
  const hoverProps = { onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false) };

  return (
    <div className="relative">
      {items ? (
        <button type="button" className={BUTTON} aria-label={label} aria-expanded={open} onClick={onToggle} {...hoverProps}>
          {picture}
        </button>
      ) : (
        <Link to={to} className={BUTTON} aria-label={label} {...hoverProps}>
          {picture}
        </Link>
      )}
      {items && open ? (
        <div className={`${POPUP} bg-white border border-gray-200 py-1`}>
          <div className="px-4 py-1 text-xs font-semibold uppercase text-gray-400">{label}</div>
          {items.map(([path, text]) => (
            <Link key={path} to={path} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
              {text}
            </Link>
          ))}
        </div>
      ) : (
        hover && <div className={`${POPUP} px-3 py-2 bg-gray-800 text-white text-sm`}>{label}</div>
      )}
    </div>
  );
}

Tool.propTypes = {
  label: PropTypes.string.isRequired,
  icon: PropTypes.elementType.isRequired,
  to: PropTypes.string,
  items: PropTypes.array,
  open: PropTypes.bool,
  onToggle: PropTypes.func,
};

function IconMenu() {
  const [openMenu, setOpenMenu] = useState(null);
  const { memberKey } = useBRTools();
  const isAdmin = useIsAdmin(memberKey);
  const tools = isAdmin ? [...TOOLS, { label: 'Page Usage', icon: UsageIcon, to: '/usage' }] : TOOLS;

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="flex flex-wrap justify-center gap-6">
        {tools.map((tool) => (
          <Tool
            key={tool.label}
            {...tool}
            open={openMenu === tool.label}
            onToggle={() => setOpenMenu(openMenu === tool.label ? null : tool.label)}
          />
        ))}
      </div>
    </div>
  );
}

export default IconMenu;
