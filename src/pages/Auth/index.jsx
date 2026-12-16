import { useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import axios from "axios";
import original from "../../assets/Images/editorial-original.webp";
import { useAuthContext } from "../../contexts/AuthContext";

function AccountForm({ signup = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { dispatch } = useAuthContext();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setBusy(true);
    try {
      if (signup) {
        await axios.post(`${import.meta.env.VITE_LINK}/auth/signup`, fields);
        navigate("/auth/login");
        return;
      }

      const { data } = await axios.post(`${import.meta.env.VITE_LINK}/auth/login`, fields);
      localStorage.setItem("bgjwt", data.token);
      dispatch({ type: "SET_LOGGED_IN", payload: { user: data.user } });
      navigate("/");
    } catch (reason) {
      setError(reason.response?.data?.message || "Could not reach the account service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="site-shell auth-page entrance">
      <div className="auth-form">
        <p className="eyebrow">Your WA Remover account</p>
        <h1>{signup ? <>Join <em>WA Remover.</em></> : <>Welcome <em>back.</em></>}</h1>
        <form onSubmit={submit}>
          <label>Username <input name="username" autoComplete="username" minLength={signup ? 3 : undefined} required /></label>
          {signup && <label>Email <input name="email" type="email" autoComplete="email" required /></label>}
          <label>Password <input name="password" type="password" minLength={signup ? 6 : undefined}
            autoComplete={signup ? "new-password" : "current-password"} required /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="studio-button studio-button--accent" disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Log in"} <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
        <p className="auth-switch">{signup ? "Already have an account?" : "New to WA Remover?"}{" "}
          <Link to={signup ? "/auth/login" : "/auth/signup"}>{signup ? "Log in" : "Create an account"}</Link>
        </p>
      </div>
      <img src={original} alt="" className="auth-photo" />
    </section>
  );
}

export default function Auth() {
  return (
    <Routes>
      <Route index element={<AccountForm key="index" />} />
      <Route path="login" element={<AccountForm key="login" />} />
      <Route path="signup" element={<AccountForm key="signup" signup />} />
      <Route path="*" element={<Navigate to="/auth/login" replace />} />
    </Routes>
  );
}
