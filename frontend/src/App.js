import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";

import Home from "@/pages/Home";
import POS from "@/pages/POS";
import KDS from "@/pages/KDS";
import FrontDisplay from "@/pages/FrontDisplay";
import OnlineOrder from "@/pages/OnlineOrder";
import Admin from "@/pages/Admin";

export default function App() {
  return (
    <div className="App min-h-screen">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/pos" element={<POS />} />
          <Route path="/kds" element={<KDS />} />
          <Route path="/front" element={<FrontDisplay />} />
          <Route path="/order" element={<OnlineOrder />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        richColors
        position="top-center"
        toastOptions={{
          style: {
            border: "2px solid #1C1917",
            boxShadow: "4px 4px 0px #1C1917",
            fontFamily: "Lato, sans-serif",
            fontWeight: 700,
          },
        }}
      />
    </div>
  );
}
