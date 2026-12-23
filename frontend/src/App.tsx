import { BrowserRouter, Routes, Route } from "react-router-dom";

import LoginPage from "./app/login/page";
import RegisterPage from "./app/register/page";
import Dashboard from "./app/dashboard/page";
import UploadPage from "./app/uploadpage/page";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage/>} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/upload" element={<UploadPage/>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;