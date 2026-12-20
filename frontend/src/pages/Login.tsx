import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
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
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState<"login" | "register">("login");
  const [submitting, setSubmitting] = useState(false);

  const [loginEmail, setLoginEmail] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [loginErrors, setLoginErrors] = useState<FormErrors>({});
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [regName, setRegName] = useState<string>("");
  const [regEmail, setRegEmail] = useState<string>("");
  const [regPassword, setRegPassword] = useState<string>("");
  const [regConfirm, setRegConfirm] = useState<string>("");
  const [regErrors, setRegErrors] = useState<FormErrors>({});
  const [showRegPassword, setShowRegPassword] = useState(false);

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
    <p className="text-[#c9342b] text-[10px] mt-1.5 h-3.5 leading-none font-mono tracking-[0.04em]">
      {msg ?? ""}
    </p>
  );

  const labelClass =
    "block text-[10px] font-mono font-medium uppercase tracking-[0.16em] text-black/45 mb-1.5";

  const inputBaseClass =
    "w-full py-2.5 text-[14px] text-[#0e0e10] bg-transparent outline-none placeholder:text-black/25 transition-colors";

  return (
    <div className="relative min-h-screen yellow-stage flex flex-col items-center justify-center px-5 pt-24 pb-12 overflow-hidden selection:bg-[#0e0e10] selection:text-[#f5d123]">
      {/* Subtle tactile studio grain */}
      <div
        className="pointer-events-none fixed inset-0 studio-grain opacity-[0.045] z-0"
        aria-hidden="true"
      />

      {/* Delicate architectural margin guide hairlines */}
      <div
        className="pointer-events-none fixed inset-y-0 left-7 w-px bg-black/[0.06] hidden lg:block z-0"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-y-0 right-7 w-px bg-black/[0.06] hidden lg:block z-0"
        aria-hidden="true"
      />

      {/* Refined car, pothole & tire-ribbon canvas layer */}
      <LoginCarAnimation cardRef={cardRef} />

      {/* Minimal editorial header bar */}
      <header className="fixed inset-x-0 top-0 h-16 px-6 md:px-10 flex items-center justify-between z-20 border-b border-black/[0.07] bg-[#fae042]/35 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <img
            src={logo}
            alt="RoadPort"
            className="w-6 h-6 object-contain"
          />
          <span className="text-[15px] font-bold tracking-[-0.03em] text-[#0e0e10]">
            RoadPort
          </span>
        </div>

        <p className="hidden lg:block font-mono text-[10px] uppercase tracking-[0.2em] text-black/50">
          Colombo Civic Network · 06.9271° N, 79.8612° E
        </p>

        <nav
          aria-label="Account mode"
          className="flex items-center gap-0.5 p-1 rounded-full bg-black/[0.07] border border-black/[0.06]"
        >
          <button
            type="button"
            onClick={switchToLogin}
            className={`px-3.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.14em] transition-all duration-250 cursor-pointer ${
              page === "login"
                ? "bg-[#0e0e10] text-[#faf8f2] shadow-sm"
                : "text-black/60 hover:text-black"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={switchToRegister}
            className={`px-3.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.14em] transition-all duration-250 cursor-pointer ${
              page === "register"
                ? "bg-[#0e0e10] text-[#faf8f2] shadow-sm"
                : "text-black/60 hover:text-black"
            }`}
          >
            Register
          </button>
        </nav>
      </header>

      {/* Main architectural split-screen stage */}
      <main
        ref={cardRef}
        className="relative z-10 w-full max-w-[920px] min-h-[540px] rounded-[6px] border border-black/[0.1] editorial-shadow overflow-hidden grid grid-cols-1 md:grid-cols-12"
      >
        {/* Left — Deep obsidian editorial showcase panel */}
        <section className="hidden md:flex md:col-span-5 obsidian-surface relative flex-col justify-between p-10 text-[#faf8f2] overflow-hidden">
          {/* Whisper-quiet topographic road contour vector */}
          <svg
            viewBox="0 0 360 540"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.16]"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <path
              d="M-20 420 C60 390, 110 310, 185 300 C260 290, 310 215, 390 190"
              stroke="#f5d123"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            <path
              d="M-30 350 C70 320, 130 245, 200 225 C270 205, 320 140, 390 110"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="0.75"
            />
            <path
              d="M-10 490 C90 450, 150 385, 225 365 C300 345, 330 290, 395 270"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="0.75"
            />
            <circle cx="185" cy="300" r="3" fill="#f5d123" />
            <circle cx="185" cy="300" r="10" stroke="#f5d123" strokeOpacity="0.45" strokeWidth="0.75" />
            <circle cx="295" cy="222" r="2.2" fill="#faf8f2" fillOpacity="0.6" />
          </svg>

          {/* Top status eyebrow */}
          <div className="relative flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#faf8f2]/65">
              <span className="w-1.5 h-1.5 rounded-full bg-[#f5d123] quiet-pulse" />
              Colombo Live Map
            </span>
            <span className="font-mono text-[10px] tracking-[0.12em] text-[#faf8f2]/35">
              LK—01
            </span>
          </div>

          {/* Center statement */}
          <div className="relative my-auto py-8">
            <div className="w-12 h-12 rounded-[4px] bg-[#faf8f2] flex items-center justify-center mb-7 shadow-sm">
              <img
                src={logo}
                alt="RoadPort emblem"
                className="w-7 h-7 object-contain"
              />
            </div>

            <h2 className="text-[28px] font-semibold tracking-[-0.035em] leading-[1.08] text-[#faf8f2] mb-4">
              Save the roads
              <br />
              before they break.
            </h2>

            <p className="text-[13px] leading-[1.6] text-[#faf8f2]/55 max-w-[260px]">
              Pin potholes, surface cracks, flooding, noise, and waste across
              Colombo so hazards get seen and resolved faster.
            </p>
          </div>

          {/* Bottom hairline metadata */}
          <div className="relative pt-5 border-t border-white/[0.1] flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#faf8f2]/45">
            <span>5 hazard types</span>
            <span>6.9271° N</span>
          </div>
        </section>

        {/* Right — Airy sunlit ivory form panel */}
        <section className="md:col-span-7 bg-[#faf8f2] px-8 py-10 sm:px-12 md:px-14 md:py-12 flex flex-col justify-center">
          {/* Mobile header mark */}
          <div className="flex md:hidden items-center gap-2.5 mb-8">
            <img src={logo} alt="RoadPort" className="w-7 h-7 object-contain" />
            <span className="text-sm font-bold tracking-[-0.02em] text-[#0e0e10]">
              RoadPort
            </span>
          </div>

          <div key={page} className="panel-enter">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-black/40 mb-2">
              {page === "login" ? "Member Access" : "New Account"}
            </p>
            <h1 className="text-[32px] font-bold tracking-[-0.038em] leading-[1.05] text-[#0e0e10] mb-2">
              {page === "login" ? "Welcome back" : "Join RoadPort"}
            </h1>
            <p className="text-[13.5px] text-black/50 mb-9">
              {page === "login"
                ? "Sign in to report road hazards and view Colombo’s live map."
                : "Create an account to start reporting hazards in your area."}
            </p>

            <form onSubmit={onFormSubmit} noValidate className="space-y-5">
              {page === "login" ? (
                <>
                  <div className="editorial-field">
                    <label htmlFor="login-email" className={labelClass}>
                      Email
                    </label>
                    <div className="relative border-b border-black/15">
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          setLoginErrors((p) => ({ ...p, email: "" }));
                        }}
                        className={inputBaseClass}
                        placeholder="you@example.com"
                      />
                      <span
                        className={`editorial-line pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] ${
                          loginErrors.email ? "bg-[#c9342b] scale-x-100" : "bg-[#0e0e10]"
                        }`}
                      />
                    </div>
                    <FieldError msg={loginErrors.email} />
                  </div>

                  <div className="editorial-field">
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="login-password"
                        className="text-[10px] font-mono font-medium uppercase tracking-[0.16em] text-black/45"
                      >
                        Password
                      </label>
                      <a
                        href="#"
                        className="text-[10px] font-mono uppercase tracking-[0.12em] text-black/40 hover:text-[#0e0e10] transition-colors"
                      >
                        Forgot?
                      </a>
                    </div>
                    <div className="relative border-b border-black/15 flex items-center">
                      <input
                        id="login-password"
                        type={showLoginPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          setLoginErrors((p) => ({ ...p, password: "" }));
                        }}
                        className={`${inputBaseClass} pr-9`}
                        placeholder="Enter password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((s) => !s)}
                        aria-label={showLoginPassword ? "Hide password" : "Show password"}
                        className="absolute right-0 p-1.5 text-black/35 hover:text-black transition-colors cursor-pointer"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                      <span
                        className={`editorial-line pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] ${
                          loginErrors.password ? "bg-[#c9342b] scale-x-100" : "bg-[#0e0e10]"
                        }`}
                      />
                    </div>
                    <FieldError msg={loginErrors.password} />
                  </div>
                </>
              ) : (
                <>
                  <div className="editorial-field">
                    <label htmlFor="reg-name" className={labelClass}>
                      Full Name
                    </label>
                    <div className="relative border-b border-black/15">
                      <input
                        id="reg-name"
                        type="text"
                        autoComplete="name"
                        value={regName}
                        onChange={(e) => {
                          setRegName(e.target.value);
                          setRegErrors((p) => ({ ...p, name: "" }));
                        }}
                        className={inputBaseClass}
                        placeholder="Aakil Rifkie"
                      />
                      <span
                        className={`editorial-line pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] ${
                          regErrors.name ? "bg-[#c9342b] scale-x-100" : "bg-[#0e0e10]"
                        }`}
                      />
                    </div>
                    <FieldError msg={regErrors.name} />
                  </div>

                  <div className="editorial-field">
                    <label htmlFor="reg-email" className={labelClass}>
                      Email
                    </label>
                    <div className="relative border-b border-black/15">
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        value={regEmail}
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          setRegErrors((p) => ({ ...p, email: "" }));
                        }}
                        className={inputBaseClass}
                        placeholder="you@example.com"
                      />
                      <span
                        className={`editorial-line pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] ${
                          regErrors.email ? "bg-[#c9342b] scale-x-100" : "bg-[#0e0e10]"
                        }`}
                      />
                    </div>
                    <FieldError msg={regErrors.email} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="editorial-field">
                      <label htmlFor="reg-password" className={labelClass}>
                        Password
                      </label>
                      <div className="relative border-b border-black/15 flex items-center">
                        <input
                          id="reg-password"
                          type={showRegPassword ? "text" : "password"}
                          autoComplete="new-password"
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            setRegErrors((p) => ({ ...p, password: "" }));
                          }}
                          className={`${inputBaseClass} pr-8`}
                          placeholder="8+ characters"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((s) => !s)}
                          aria-label={showRegPassword ? "Hide password" : "Show password"}
                          className="absolute right-0 p-1 text-black/35 hover:text-black transition-colors cursor-pointer"
                        >
                          {showRegPassword ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span
                          className={`editorial-line pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] ${
                            regErrors.password ? "bg-[#c9342b] scale-x-100" : "bg-[#0e0e10]"
                          }`}
                        />
                      </div>
                      <FieldError msg={regErrors.password} />
                    </div>

                    <div className="editorial-field">
                      <label htmlFor="reg-confirm" className={labelClass}>
                        Confirm
                      </label>
                      <div className="relative border-b border-black/15">
                        <input
                          id="reg-confirm"
                          type={showRegPassword ? "text" : "password"}
                          autoComplete="new-password"
                          value={regConfirm}
                          onChange={(e) => {
                            setRegConfirm(e.target.value);
                            setRegErrors((p) => ({ ...p, confirm: "" }));
                          }}
                          className={inputBaseClass}
                          placeholder="Repeat password"
                        />
                        <span
                          className={`editorial-line pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] ${
                            regErrors.confirm ? "bg-[#c9342b] scale-x-100" : "bg-[#0e0e10]"
                          }`}
                        />
                      </div>
                      <FieldError msg={regErrors.confirm} />
                    </div>
                  </div>
                </>
              )}

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="editorial-cta group w-full h-12 rounded-[3px] bg-[#0e0e10] text-[#faf8f2] hover:text-[#0e0e10] focus-visible:text-[#0e0e10] font-mono text-[11px] font-medium uppercase tracking-[0.18em] flex items-center justify-center gap-2.5 transition-colors duration-300 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{page === "login" ? "Signing in" : "Creating"}</span>
                    </>
                  ) : (
                    <>
                      <span>{page === "login" ? "Sign in" : "Create account"}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-7 pt-5 border-t border-black/[0.08] flex items-center justify-between text-[12px] text-black/45">
              <span>{page === "login" ? "New to RoadPort?" : "Already have an account?"}</span>
              <button
                type="button"
                onClick={page === "login" ? switchToRegister : switchToLogin}
                className="font-semibold text-[#0e0e10] underline underline-offset-4 decoration-black/25 hover:decoration-[#0e0e10] transition-colors cursor-pointer"
              >
                {page === "login" ? "Create an account" : "Sign in"}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet bottom-left footer metadata */}
      <footer className="hidden md:block fixed bottom-5 left-7 z-20 font-mono text-[10px] uppercase tracking-[0.18em] text-black/50">
        RoadPort · Colombo Road Network
      </footer>
    </div>
  );
}
