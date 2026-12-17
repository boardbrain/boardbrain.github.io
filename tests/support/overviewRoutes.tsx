import { Route, Routes } from 'react-router';
import { GamesView } from '@/ui/views/management/GamesView';
import { GameView } from '@/ui/views/management/GameView';
import { GroupView } from '@/ui/views/management/GroupView';
import { GroupsView } from '@/ui/views/management/GroupsView';
import { PersonView } from '@/ui/views/management/PersonView';
import { PersonsView } from '@/ui/views/management/PersonsView';
import { RecentMatchesView } from '@/ui/views/management/RecentMatchesView';
import { ResultDetailView } from '@/ui/views/management/ResultDetailView';

/**
 * The person, table and game pages with their addresses as in `src/main.tsx`, so tests can jump
 * between them (US-VW-05, US-VW-02, US-VW-07, US-ER-04, US-VW-08), and the lists deleting leads
 * back to (design I5-B).
 */
export function OverviewRoutes(): React.JSX.Element {
  return (
    <Routes>
      <Route path="/verwaltung/partien" element={<RecentMatchesView />} />
      <Route path="/verwaltung/personen" element={<PersonsView />} />
      <Route path="/verwaltung/personen/:personId" element={<PersonView />} />
      <Route path="/verwaltung/gruppen" element={<GroupsView />} />
      <Route path="/verwaltung/gruppen/:groupId" element={<GroupView />} />
      <Route path="/verwaltung/gruppen/:groupId/bearbeiten" element={<GroupView isEditing />} />
      <Route
        path="/verwaltung/gruppen/:groupId/ergebnisse/:matchId"
        element={<ResultDetailView />}
      />
      <Route path="/verwaltung/spiele" element={<GamesView />} />
      <Route path="/verwaltung/spiele/neu" element={<GamesView isCreating />} />
      <Route path="/verwaltung/spiele/:gameId" element={<GameView />} />
      <Route path="/verwaltung/spiele/:gameId/bearbeiten" element={<GameView isEditing />} />
    </Routes>
  );
}
