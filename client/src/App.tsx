import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import AppLayout from "./components/AppLayout";

import DashboardPage from "./pages/DashboardPage";
import AnalysePage from "./pages/AnalysePage";
import TasksPage from "./pages/TasksPage";
import NotesPage from "./pages/NotesPage";
import NoteDetailPage from "./pages/NoteDetailPage";
import ProjectsPage from "./pages/ProjectsPage";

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
            element={<NotesPage />}
          />

          <Route
            path="notes/:id"
            element={<NoteDetailPage />}
          />

          <Route
            path="projects"
            element={<ProjectsPage />}
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
