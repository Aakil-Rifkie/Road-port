import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import LoginCarAnimation from "../components/LoginCarAnimation";
import type { PublicUser } from "../types/user";
import API from "../api/axios";

type FormErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
};

interface Props {
  onLogin: (user: PublicUser) => void;
}

export default function Login({ onLogin }: Props) {
  const navigate = useNavigate();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState<"login" | "register">("login");
  const [submitting, setSubmitting] = useState(false);

  const [loginEmail, setLoginEmail] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [loginErrors, setLoginErrors] = useState<FormErrors>({});

  const [regName, setRegName] = useState<string>("");
  const [regEmail, setRegEmail] = useState<string>("");
  const [regPassword, setRegPassword] = useState<string>("");
  const [regConfirm, setRegConfirm] = useState<string>("");
  const [regErrors, setRegErrors] = useState<FormErrors>({});

  const isValidEmail = (v: string): boolean =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  const validateLogin = (): FormErrors => {
    const errs: FormErrors = {};
    if (!loginEmail) errs.email = "Email is required.";
    else if (!isValidEmail(loginEmail)) errs.email = "Enter a valid email address.";
    if (!loginPassword) errs.password = "Password is required.";
    return errs;
  };

  const validateRegister = (): FormErrors => {
    const errs: FormErrors = {};
    if (!regName) errs.name = "Name is required.";
    if (!regEmail) errs.email = "Email is required.";
    else if (!isValidEmail(regEmail)) errs.email = "Enter a valid email address.";
    if (!regPassword) errs.password = "Password is required.";
    else if (regPassword.length < 8) errs.password = "At least 8 characters.";
    else if (!/[A-Z]/.test(regPassword)) errs.password = "Needs an uppercase letter.";
    else if (!/[0-9]/.test(regPassword)) errs.password = "Needs a number.";
    if (!regConfirm) errs.confirm = "Please confirm your password.";
    else if (regConfirm !== regPassword) errs.confirm = "Passwords do not match.";
    return errs;
  };

  const handleLogin = async () => {
    const errs = validateLogin();
    setLoginErrors(errs);
    if (Object.keys(errs).length === 0) {
      setSubmitting(true);
      try {
        const response = await API.post<PublicUser>(
          "/users/login",
          { email: loginEmail, password: loginPassword },
          { withCredentials: true },
        );
        const userData = response.data;
        localStorage.setItem("user", JSON.stringify(userData));
        onLogin(userData);
        navigate(userData.role === "admin" ? "/admin" : "/dashboard");
      } catch (error: any) {
        setLoginErrors({
          email: error.response?.data?.message || "Login failed.",
        });
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleRegister = async () => {
    const errs = validateRegister();
    setRegErrors(errs);
    if (Object.keys(errs).length === 0) {
      setSubmitting(true);
      try {
        const response = await API.post<PublicUser>(
          "/users",
          {
            fullname: regName,
            email: regEmail,
            password: regPassword,
            confirmPass: regConfirm,
          },
          { withCredentials: true },
        );
        const userData = response.data;
        localStorage.setItem("user", JSON.stringify(userData));
        setPage("login");
        setRegName("");
        setRegEmail("");
        setRegPassword("");
        setRegConfirm("");
      } catch (error: any) {
        setRegErrors({
          email: error.response?.data?.message || "Registration failed.",
        });
      } finally {
        setSubmitting(false);
      }
    }
  };

  const onFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (page === "login") void handleLogin();
    else void handleRegister();
  };

  const switchToRegister = () => {
    setLoginErrors({});
    setPage("register");
  };

  const switchToLogin = () => {
    setRegErrors({});
    setPage("login");
  };

  const FieldError = ({ msg }: { msg?: string }) => (
    <p className="text-red-400 text-[10px] mt-0.5 h-3.5 leading-none font-bold uppercase tracking-wider">
      {msg ?? ""}
    </p>
  );

  const inputClass = (err?: string) =>
    `w-full border-b-2 px-0 py-2 text-sm bg-transparent outline-none transition-all
    placeholder:text-gray-300 font-mono
    ${err ? "border-red-400" : "border-gray-200 focus:border-black"}`;

  return (
    <div className="min-h-screen w-full grid grid-cols-1 md:grid-cols-12 overflow-hidden bg-white">
      {/* LEFT — Classic RoadPort Login / Register Panel */}
      <section className="md:col-span-5 lg:col-span-5 bg-white flex flex-col justify-between px-8 py-8 sm:px-12 lg:px-16 border-r border-black/[0.08] min-h-screen font-mono relative z-10">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="RoadPort" className="w-7 h-7 object-contain" />
            <span className="text-sm font-black uppercase tracking-widest text-gray-900">
              RoadPort
            </span>
          </div>

          <nav
            aria-label="Account mode"
            className="flex items-center gap-0.5 p-1 rounded-full bg-gray-100 border border-gray-200/80"
          >
            <button
              type="button"
              onClick={switchToLogin}
              className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-wider transition-all cursor-pointer ${
                page === "login"
                  ? "bg-black text-white font-bold"
                  : "text-gray-500 hover:text-black"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={switchToRegister}
              className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-wider transition-all cursor-pointer ${
                page === "register"
                  ? "bg-black text-white font-bold"
                  : "text-gray-500 hover:text-black"
              }`}
            >
              Register
            </button>
          </nav>
        </header>

        {/* Center form */}
        <div className="w-full max-w-sm mx-auto my-auto py-10">
          <div className="w-2 h-2 rounded-full bg-yellow-400 mb-5" />
          <h1 className="text-2xl font-black uppercase tracking-tight text-gray-900 mb-1">
            {page === "login" ? "Welcome back" : "Create account"}
          </h1>
          <p className="text-[11px] text-gray-400 uppercase tracking-widest mb-8">
            {page === "login" ? "Sign in to continue" : "Join the network"}
          </p>

          <form onSubmit={onFormSubmit} noValidate>
            {page === "login" ? (
              <div className="space-y-5">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    Email
                  </label>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      setLoginErrors((p) => ({ ...p, email: "" }));
                    }}
                    className={inputClass(loginErrors.email)}
                    placeholder="your@email.com"
                  />
                  <FieldError msg={loginErrors.email} />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    Password
                  </label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      setLoginErrors((p) => ({ ...p, password: "" }));
                    }}
                    className={inputClass(loginErrors.password)}
                    placeholder="••••••••"
                  />
                  <FieldError msg={loginErrors.password} />
                  <div className="text-right mt-1">
                    <a
                      href="#"
                      className="text-[10px] text-gray-400 hover:text-gray-700 transition-colors uppercase tracking-widest"
                    >
                      Forgot password?
                    </a>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-yellow-400 hover:bg-black hover:text-white text-black font-black py-3.5 rounded-2xl transition-all uppercase text-xs tracking-widest mt-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting ? "Signing In..." : "Sign In"}
                </button>

                <p className="text-center text-[11px] text-gray-400 pt-1">
                  No account?{" "}
                  <button
                    type="button"
                    onClick={switchToRegister}
                    className="text-black font-black hover:text-yellow-500 transition-colors underline underline-offset-2 cursor-pointer"
                  >
                    Register here
                  </button>
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => {
                      setRegName(e.target.value);
                      setRegErrors((p) => ({ ...p, name: "" }));
                    }}
                    className={inputClass(regErrors.name)}
                    placeholder="John Doe"
                  />
                  <FieldError msg={regErrors.name} />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    Email
                  </label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => {
                      setRegEmail(e.target.value);
                      setRegErrors((p) => ({ ...p, email: "" }));
                    }}
                    className={inputClass(regErrors.email)}
                    placeholder="your@email.com"
                  />
                  <FieldError msg={regErrors.email} />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    Password
                  </label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => {
                      setRegPassword(e.target.value);
                      setRegErrors((p) => ({ ...p, password: "" }));
                    }}
                    className={inputClass(regErrors.password)}
                    placeholder="••••••••"
                  />
                  <FieldError msg={regErrors.password} />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={regConfirm}
                    onChange={(e) => {
                      setRegConfirm(e.target.value);
                      setRegErrors((p) => ({ ...p, confirm: "" }));
                    }}
                    className={inputClass(regErrors.confirm)}
                    placeholder="••••••••"
                  />
                  <FieldError msg={regErrors.confirm} />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-yellow-400 hover:bg-black hover:text-white text-black font-black py-3.5 rounded-2xl transition-all uppercase text-xs tracking-widest mt-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting ? "Creating..." : "Create Account"}
                </button>

                <p className="text-center text-[11px] text-gray-400 pt-1">
                  Already registered?{" "}
                  <button
                    type="button"
                    onClick={switchToLogin}
                    className="text-black font-black hover:text-yellow-500 transition-colors underline underline-offset-2 cursor-pointer"
                  >
                    Sign in
                  </button>
                </p>
              </div>
            )}
          </form>
        </div>

        {/* Bottom metadata */}
        <footer className="flex items-center justify-between text-[10px] text-gray-400 uppercase tracking-widest">
          <span>Colombo Road Network</span>
          <span>06.9271° N</span>
        </footer>
      </section>

      {/* RIGHT — Dedicated Sunlit Yellow Car Animation Stage */}
      <section
        ref={stageRef}
        className="hidden md:block md:col-span-7 lg:col-span-7 relative yellow-stage overflow-hidden min-h-screen"
      >
        {/* Subtle tactile studio grain */}
        <div
          className="pointer-events-none absolute inset-0 studio-grain opacity-[0.045] z-0"
          aria-hidden="true"
        />

        {/* Quiet corner editorial caption */}
        <div className="pointer-events-none absolute top-8 left-8 right-8 flex items-center justify-between z-10 font-mono text-[10px] uppercase tracking-[0.2em] text-black/45">
          <span>Work with us to save the roads</span>
          <span>LK — 01</span>
        </div>

        {/* Subtle small bottom copy balancing the replay button */}
        <p className="pointer-events-none absolute bottom-7 left-8 z-10 font-mono text-[10px] uppercase tracking-[0.16em] text-black/45 max-w-[300px] leading-relaxed">
          Map road hazards across Colombo before someone hits them.
        </p>

        {/* Car, pothole, and continuous tire-ribbon canvas */}
        <LoginCarAnimation stageRef={stageRef} />
      </section>
    </div>
  );
}
