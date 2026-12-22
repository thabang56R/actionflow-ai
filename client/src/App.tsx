import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import AppLayout from "./components/AppLayout";
import DashboardPage from "./pages/DashboardPage";
import TasksPage from "./pages/TasksPage";
import AnalysePage from "./pages/AnalysePage";
import { PageHeader, EmptyState } from "./components/ui";

function PendingPage({ title }: { title: string }) {
  return (
    <>
      <PageHeader
        title={title}
        description="ActionFlow AI workspace"
      />
      <EmptyState
        title="Module under development"
        description="This feature will be available in the next implementation phase."
      />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route
            path="analyse"
            element={<AnalysePage />}
          />
          <Route
            path="tasks"
            element={<TasksPage />}
          />
          <Route
            path="notes"
            element={<PendingPage title="Saved notes" />}
          />
          <Route
            path="notes/:id"
            element={<PendingPage title="Note details" />}
          />
          <Route
            path="projects"
            element={<PendingPage title="Projects" />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
