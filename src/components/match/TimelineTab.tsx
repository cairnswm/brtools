import { useEffect } from 'react';
import SheetTables from '../tools/SheetTables';
import { TaskStatus } from '../tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { loadTimeline, timelineSheet, type Score } from '../../utils/timeline';
import type { MatchData } from '../../types/match';

function TimelineTab({ match }: { match: MatchData }) {
  const { memberKey } = useBRTools();
  const { data, loading, error, run } = useTask<Score[]>();

  useEffect(() => {
    run(() => loadTimeline(match, memberKey));
  }, [match, memberKey, run]);

  return (
    <>
      <TaskStatus loading={loading} error={error} />
      {data && <SheetTables sheets={[timelineSheet(data, match.teams)]} fileName={`timeline_${match.id}`} />}
    </>
  );
}

export default TimelineTab;
