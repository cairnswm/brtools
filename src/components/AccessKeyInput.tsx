import { useState, type FormEvent, type ReactNode } from 'react';
import { useBRTools } from '../hooks/useBRTools';

/** Keys look like "m=2&mk=abc123". */
const KEY_PATTERN = /^m=\d+&mk=[^&\s]+$/;

/**
 * Asks for the member's access key and saves it. Nothing is saved until the
 * button is pressed, so pages waiting for a key don't open on a half-typed one.
 */
function AccessKeyInput({ reason }: { reason: ReactNode }) {
  const { memberKey, setMemberKey } = useBRTools();
  const [draft, setDraft] = useState<string>(memberKey);
  const [invalid, setInvalid] = useState(false);
  const key = draft.trim();
  const unchanged = key === memberKey;

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // An empty key is allowed: it is how a saved key is removed.
    if (key && !KEY_PATTERN.test(key)) {
      setInvalid(true);
      return;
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
            setInvalid(false);
          }}
          placeholder="m=1234&mk=..."
          autoComplete="off"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button type="submit" disabled={unchanged} className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-semibold text-sm">
          {unchanged && memberKey ? 'Saved' : 'Save key'}
        </button>
      </div>
      {invalid && <p className="mt-2 text-sm text-red-700">That doesn&rsquo;t look like an access key. It starts with &ldquo;m=&rdquo; and contains &ldquo;&amp;mk=&rdquo;.</p>}
      <p className="mt-3 text-sm text-gray-600">
        You&rsquo;ll find it in the Me | Account section on Blackout Rugby Classic. It is saved in this browser and sent
        with your requests to fetch your data from the game; we don&rsquo;t store it in our database.
      </p>
    </form>
  );
}

export default AccessKeyInput;
