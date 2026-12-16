import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./Home";
import UploadPage from "./UploadPage";
import Information from "./Information";

export default function Frontend() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="home" element={<Navigate to="/" replace />} />
      <Route path="upload" element={<UploadPage key="upload" />} />
      <Route path="background-removal" element={<UploadPage key="remove" />} />
      <Route path="blur-background" element={<UploadPage key="blur" initialMode="blur" />} />
      <Route path="custom-background" element={<UploadPage key="replace" initialMode="replace" />} />
      <Route path="about" element={<Information key="about" page="about" />} />
      <Route path="help-center" element={<Information key="help" page="help" />} />
      <Route path="contact" element={<Navigate to="/help-center" replace />} />
      <Route path="pricing" element={<Navigate to="/upload" replace />} />
      <Route path="ecommerce" element={<Navigate to="/custom-background" replace />} />
      <Route path="photographer" element={<Navigate to="/blur-background" replace />} />
      <Route path="app-developer" element={<Navigate to="/background-removal" replace />} />
      <Route path="*" element={<Information key="missing" page="missing" />} />
    </Routes>
  );
}
