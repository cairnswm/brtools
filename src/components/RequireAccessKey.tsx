import type { ReactNode } from 'react';
import { useBRTools } from '../hooks/useBRTools';
import AccessKeyInput from './AccessKeyInput';
import ToolPage from './tools/ToolPage';

interface Props {
  /** The tool's name, shown while asking for the key. */
  title: string;
  /** Why this tool needs the key. */
  reason: string;
  children: ReactNode;
}

/** Shows the tool only once there is an access key, asking for one first. */
function RequireAccessKey({ title, reason, children }: Props) {
  const { memberKey } = useBRTools();
  if (memberKey) return children;
  return (
    <ToolPage title={title}>
      <div className="max-w-2xl">
        <AccessKeyInput reason={reason} />
      </div>
    </ToolPage>
  );
}

export default RequireAccessKey;
