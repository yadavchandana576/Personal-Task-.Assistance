import { useState } from 'react';
import { Layout, type PageId } from '@/components/layout/Layout';
import { DashboardPage } from '@/pages/DashboardPage';
import { TasksPage } from '@/pages/TasksPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { SettingsPage } from '@/pages/SettingsPage';

function App() {
  const [page, setPage] = useState<PageId>('dashboard');

  return (
    <Layout page={page} onNavigate={setPage}>
      {page === 'dashboard' && <DashboardPage onNavigate={setPage} />}
      {page === 'tasks' && <TasksPage />}
      {page === 'assistant' && <AssistantPage />}
      {page === 'calendar' && <CalendarPage />}
      {page === 'settings' && <SettingsPage />}
    </Layout>
  );
}

export default App;
