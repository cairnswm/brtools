import { Link } from 'react-router-dom';
import { useBRTools } from '../hooks/useBRTools';
import Header from '../components/Header';
import AccessKeyInput from '../components/AccessKeyInput';
import IconMenu from '../components/IconMenu';
import TeamsList from '../components/TeamsList';
import { accessElf } from '../components/accessElf';

function HomePage() {
  const { loading, error, teams, memberKey, keyProblem, memberData } = useBRTools();

  accessElf.track("Home");

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-NZ', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Header />

      <div className="w-full px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Welcome to BlackoutRugby Tools</h1>
        
        {(!memberKey || keyProblem) && <AccessKeyInput reason="The home page lists your teams, so it needs your access key to find them." />}
        <IconMenu />

        {loading && (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          </div>
        )}

        {error && !keyProblem && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6">
            {error}
          </div>
        )}

        {memberData && (
          <div className="bg-white shadow rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2 text-gray-700">
              <span className="font-semibold">
                {memberData.username}
                {memberData.premium === 1 && <span className="text-amber-600"> (Premium)</span>}
              </span>
              <span className="text-gray-500">•</span>
              <span className="text-sm">Playing since {formatDate(memberData.dateregistered)}</span>
            </div>
          </div>
        )}

        <TeamsList />

        {!loading && !error && !keyProblem && teams.length === 0 && memberKey && (
          <div className="text-center text-gray-600">
            No teams found. Check your access key in <Link to="/settings" className="text-blue-600 underline">Settings</Link>.
          </div>
        )}
      </div>
    </div>
  );
}

export default HomePage