import { useState } from 'react';
import { Link } from 'react-router-dom';
import StadiumIcon from './StadiumIcon';
import ScoutingIcon from './ScoutingIcon';
import InternationalsIcon from './InternationalsIcon';
import ExportIcon from './ExportIcon';
import PrematchIcon from './PrematchIcon';
import UsageIcon from './UsageIcon';
import { useBRTools } from '../hooks/useBRTools';
import { useIsAdmin } from '../hooks/useIsAdmin';

function IconMenu() {
  const [showStadiumTooltip, setShowStadiumTooltip] = useState(false);
  const [showScoutingTooltip, setShowScoutingTooltip] = useState(false);
  const [showInternationalsTooltip, setShowInternationalsTooltip] = useState(false);
  const [showExportTooltip, setShowExportTooltip] = useState(false);
  const [showPrematchTooltip, setShowPrematchTooltip] = useState(false);
  const [showUsageTooltip, setShowUsageTooltip] = useState(false);
  const { memberKey } = useBRTools();
  const isAdmin = useIsAdmin(memberKey);

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="flex justify-center space-x-6">
        <div className="relative">
          <Link
            to="/stadium-calculator"
            className="block p-2 hover:bg-gray-100 rounded-lg transition-colors"
            onMouseEnter={() => setShowStadiumTooltip(true)}
            onMouseLeave={() => setShowStadiumTooltip(false)}
          >
            <StadiumIcon
              width={32}
              height={32}
              className="text-gray-600 hover:text-gray-900"
            />
          </Link>
          {showStadiumTooltip && (
            <div className="absolute left-1/2 transform -translate-x-1/2 mt-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg shadow-lg z-10 whitespace-nowrap">
              Stadium Calculator
            </div>
          )}
        </div>

        <div className="relative">
          <Link
            to="/scouting"
            className="block p-2 hover:bg-gray-100 rounded-lg transition-colors"
            onMouseEnter={() => setShowScoutingTooltip(true)}
            onMouseLeave={() => setShowScoutingTooltip(false)}
          >
            <ScoutingIcon
              width={32}
              height={32}
              className="text-gray-600 hover:text-gray-900"
            />
          </Link>
          {showScoutingTooltip && (
            <div className="absolute left-1/2 transform -translate-x-1/2 mt-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg shadow-lg z-10 whitespace-nowrap">
              Scouting
            </div>
          )}
        </div>

        <div className="relative">
          <Link
            to="/internationals"
            className="block p-2 hover:bg-gray-100 rounded-lg transition-colors"
            onMouseEnter={() => setShowInternationalsTooltip(true)}
            onMouseLeave={() => setShowInternationalsTooltip(false)}
          >
            <InternationalsIcon
              width={32}
              height={32}
              className="text-gray-600 hover:text-gray-900"
            />
          </Link>
          {showInternationalsTooltip && (
            <div className="absolute left-1/2 transform -translate-x-1/2 mt-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg shadow-lg z-10 whitespace-nowrap">
              Internationals
            </div>
          )}
        </div>

        <div className="relative">
          <Link
            to="/export"
            className="block p-2 hover:bg-gray-100 rounded-lg transition-colors"
            onMouseEnter={() => setShowExportTooltip(true)}
            onMouseLeave={() => setShowExportTooltip(false)}
          >
            <ExportIcon
              width={32}
              height={32}
              className="text-gray-600 hover:text-gray-900"
            />
          </Link>
          {showExportTooltip && (
            <div className="absolute left-1/2 transform -translate-x-1/2 mt-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg shadow-lg z-10 whitespace-nowrap">
              Match Export
            </div>
          )}
        </div>

        <div className="relative">
          <Link
            to="/prematch"
            className="block p-2 hover:bg-gray-100 rounded-lg transition-colors"
            onMouseEnter={() => setShowPrematchTooltip(true)}
            onMouseLeave={() => setShowPrematchTooltip(false)}
          >
            <PrematchIcon
              width={32}
              height={32}
              className="text-gray-600 hover:text-gray-900"
            />
          </Link>
          {showPrematchTooltip && (
            <div className="absolute left-1/2 transform -translate-x-1/2 mt-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg shadow-lg z-10 whitespace-nowrap">
              Pre-Match Report
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="relative">
            <Link
              to="/usage"
              className="block p-2 hover:bg-gray-100 rounded-lg transition-colors"
              onMouseEnter={() => setShowUsageTooltip(true)}
              onMouseLeave={() => setShowUsageTooltip(false)}
            >
              <UsageIcon
                width={32}
                height={32}
                className="text-gray-600 hover:text-gray-900"
              />
            </Link>
            {showUsageTooltip && (
              <div className="absolute left-1/2 transform -translate-x-1/2 mt-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg shadow-lg z-10 whitespace-nowrap">
                Page Usage
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default IconMenu;