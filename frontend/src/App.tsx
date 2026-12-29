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
import ManageUsers from "./app/admin/users/page";
import DocumentsPage from "./app/expert/documents/page";
import FaqsPage from "./app/expert/faqs/page";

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

          {/* Visitors and experts */}
          <Route element={<ProtectedRoute roles={["visitor", "expert"]} />}>
            <Route path="/chat" element={<ChatPage />} />
          </Route>

          {/* Experts only */}
          <Route element={<ProtectedRoute roles={["expert"]} />}>
            <Route path="/expert/dashboard" element={<ExpertDashboard />} />
            <Route path="/expert/upload" element={<UploadPage />} />
            <Route path="/expert/questions" element={<VisitorQuestions />} />
            <Route path="/expert/documents" element={<DocumentsPage />} />
            <Route path="/expert/faqs" element={<FaqsPage />} />
          </Route>

          {/* Admins only. This is their one page. */}
          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route path="/admin/users" element={<ManageUsers />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;