import { useLayoutEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Frontend from "./Frontend";
import Auth from "./Auth";
import Dashboard from "./Dashboard";

export default function SiteRoutes() {
  const { hash, pathname, key } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [hash, pathname, key]);

  return (
    <Routes>
      <Route path="/*" element={<Frontend />} />
      <Route path="/auth/*" element={<Auth />} />
      <Route path="/user/dashboard/*" element={<Dashboard />} />
    </Routes>
  );
}
