import "./App.css";
import Routes from "./pages/Routes";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main id="main-content"><Routes /></main>
      <Footer />
    </>
  );
}
