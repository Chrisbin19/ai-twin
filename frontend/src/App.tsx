import { BrowserRouter, Routes, Route } from "react-router-dom";

import LoginPage from "./app/login/page";
import RegisterPage from "./app/register/page";
import Dashboard from "./app/dashboard/page";
import UploadPage from "./app/uploadpage/page";
import ChatPage from "./app/chat/page";
import NotFound from "./components/notfound/notfound";
import { Toaster } from "sonner"
import { AuthProvider } from "./auth/AuthContext";
import ProtectedRoute from "./auth/ProtectedRoute";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute role="expert" />}>
                <Route path="/expert/upload" element={<UploadPage />} />
            </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/chat/:expertId" element={<ChatPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;