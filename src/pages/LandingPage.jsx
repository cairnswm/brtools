import { Link } from 'react-router-dom';
import { useBRTools } from '../hooks/useBRTools';
import { accessElf } from '../components/accessElf';
import AccessKeyInput from '../components/AccessKeyInput';

const LandingPage = () => {
  console.log('[Debug] LandingPage: Component initializing at path:', window.location.pathname)
  const { memberKey } = useBRTools();

  console.log('[Debug] LandingPage: Rendering with memberKey:', !!memberKey)

  accessElf.track("Landing");
  
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">BlackoutRugby Tools</h1>
          <p className="text-xl text-gray-600 mb-8">Enhance your BlackoutRugby experience with our tools</p>
          <Link
            to="/home"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Open App
          </Link>
        </div>

        <div className="mt-16 max-w-2xl mx-auto">
          <AccessKeyInput reason="Entering your access key lets the tools show your own teams and players. Some tools work without it, but others, such as Friendly Comps, need it." />
        </div>

        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-4">Stadium Calculator</h3>
              <p className="text-gray-600">Calculate optimal stadium seating distribution based on your club's membership.</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-4">Player Lists</h3>
              <p className="text-gray-600">View detailed player information with sortable lists, skill statistics, and Excel export capabilities.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LandingPage;
