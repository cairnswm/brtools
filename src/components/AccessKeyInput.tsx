import { useState, type FormEvent, type ReactNode } from 'react';
import { useBRTools } from '../hooks/useBRTools';
import { KEY_PROBLEMS, WHERE_TO_FIND_KEY, checkAccessKey, type KeyProblem } from '../utils/accessKey';

/**
 * Asks for the member's access key and saves it once it has been checked. Nothing
 * is saved until the button is pressed, so pages waiting for a key don't open on
 * a half-typed one.
 */
function AccessKeyInput({ reason }: { reason: ReactNode }) {
  const { memberKey, setMemberKey, keyProblem } = useBRTools();
  const [draft, setDraft] = useState<string>(memberKey);
  const [refused, setRefused] = useState<KeyProblem | null>(null);
  const [checking, setChecking] = useState(false);
  const key = draft.trim();
  const unchanged = key === memberKey;
  // What was just typed, else what is wrong with the key saved earlier.
  const problem: KeyProblem | null = refused ?? (unchanged ? keyProblem : null);

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (checking) return;
    setRefused(null);
    // An empty key is how a saved key is removed.
    if (key) {
      setChecking(true);
      const found = await checkAccessKey(key);
      setChecking(false);
      if (found) {
        setRefused(found);
        return;
      }
    }
    setDraft(key);
    setMemberKey(key);
  };

  return (
    <form onSubmit={save} className="bg-white rounded-lg shadow-md p-6 mb-6 text-left">
      <h2 className="text-xl font-semibold mb-2">Access Key</h2>
      <p className="text-sm text-gray-600 mb-4">{reason}</p>
      <label htmlFor="memberKey" className="block text-sm font-medium text-gray-700 mb-1">
        Your access key
      </label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          id="memberKey"
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setRefused(null);
          }}
          placeholder="m=1234&mk=..."
          autoComplete="off"
          aria-invalid={Boolean(problem)}
          className={`flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${problem ? 'border-red-500' : 'border-gray-300'}`}
        />
        <button type="submit" disabled={unchanged || checking} className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-semibold text-sm">
          {checking ? 'Checking…' : unchanged && memberKey && !problem ? 'Saved' : 'Save key'}
        </button>
      </div>
      {problem && (
        <p role="alert" className="mt-3 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-sm">
          {KEY_PROBLEMS[problem]} Get your key from the Blackout Rugby menu: {WHERE_TO_FIND_KEY}.
        </p>
      )}
      <p className="mt-3 text-sm text-gray-600">
        You&rsquo;ll find it in Blackout Rugby under {WHERE_TO_FIND_KEY}. It is saved in this browser and sent with your
        requests to fetch your data from the game. We record your member number, and keys that don&rsquo;t work are
        logged so we can help you.
      </p>
    </form>
  );
}

export default AccessKeyInput;
