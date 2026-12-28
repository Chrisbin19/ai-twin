import { BrowserRouter, Routes, Route } from "react-router-dom";

import LoginPage from "./app/login/page";
import RegisterPage from "./app/register/page";
import ExpertDashboard from "./app/expert/dashboard/page";
import UploadPage from "./app/expert/uploadpage/page";
import ChatPage from "./app/chat/page";
import NotFound from "./components/notfound/notfound";
import { Toaster } from "sonner"
import { AuthProvider } from "./auth/AuthContext";
import ProtectedRoute from "./auth/ProtectedRoute";
import GuestRoute from "./auth/GuestRoute";
import AuthLayout from "./components/auth/AuthLayout";
import HomeRoute from "./auth/HomeRoute";
import VisitorQuestions from "./app/expert/questions/page";
import DocumentsPage from "./app/expert/documents/page";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="bottom-right" richColors />
        <Routes>
          {/* Sends each person to the right place */}
          <Route path="/" element={<HomeRoute />} />

          {/* Only when logged out */}
          <Route element={<GuestRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
          </Route>

          {/* Any logged-in user */}
          <Route element={<ProtectedRoute />}>
            <Route path="/chat" element={<ChatPage />} />
          </Route>

          {/* Experts only */}
          <Route element={<ProtectedRoute role="expert" />}>
            <Route path="/expert/dashboard" element={<ExpertDashboard />} />
            <Route path="/expert/upload" element={<UploadPage />} />
            <Route path="/expert/questions" element={<VisitorQuestions />} />
            <Route path="/expert/documents" element={<DocumentsPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;