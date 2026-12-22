import { BrowserRouter, Routes, Route } from "react-router-dom";

import LoginPage from "./app/login/page";
import RegisterPage from "./app/register/page";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;