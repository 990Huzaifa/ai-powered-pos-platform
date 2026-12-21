import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { ArrowRight, Eye, EyeOff, Mail } from "lucide-react";
import logo from "../../assets/knowhere-logo.svg";
import { APP_NAME, COMPANY_NAME } from "../utils";
import { buildApiUrl } from "../utils/helper";
import { getAuthSession, setAuthSession } from "../utils/auth";

type LoginFormState = {
  email: string;
  password: string;
};

const emptyForm: LoginFormState = { email: "", password: "" };

export default function MasterLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [form, setForm] = useState<LoginFormState>(emptyForm);

  const existingSession = getAuthSession();

  useEffect(() => {
    document.title = `${APP_NAME} | Master Login`;
  }, []);

  if (existingSession?.accessToken) {
    return <Navigate to="/master" replace />;
  }

  const handleChange = (field: keyof LoginFormState) => (event: ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch(buildApiUrl("platform/auth/signin"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || data?.error || "Unable to sign in.");
      }

      if (!data?.access_token || !data?.user) {
        throw new Error("Invalid login response.");
      }

      setAuthSession({
        accessToken: data.access_token,
        user: data.user,
        signedInAt: new Date().toISOString(),
      });

      const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || "/master";
      navigate(fromPath, { replace: true });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070707] text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 size-[28rem] rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -right-16 bottom-0 size-[24rem] rounded-full bg-white/5 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-center gap-10 px-6 py-10 lg:flex-row lg:items-center lg:gap-16 lg:px-10">
        <div className="hidden max-w-md lg:block">
          <div className="flex items-center gap-3">
            <img src={logo} alt={APP_NAME} className="size-11 rounded-2xl" />
            <div>
              <p className="text-lg font-semibold tracking-tight">{APP_NAME}</p>
              <p className="text-sm text-white/55">{COMPANY_NAME}</p>
            </div>
          </div>

          <h1 className="mt-10 text-4xl font-semibold leading-tight tracking-tight">
            Platform admin sign in
          </h1>
          <p className="mt-4 text-base leading-7 text-white/65">
            Manage tenants, billing, and platform settings from one place.
          </p>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <img src={logo} alt={APP_NAME} className="size-11 rounded-2xl" />
            <div>
              <p className="font-semibold">{APP_NAME}</p>
              <p className="text-sm text-white/60">{COMPANY_NAME}</p>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white p-8 text-[#0a0a0a] shadow-[0_24px_80px_rgba(0,0,0,0.35)]">
            <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
            <p className="mt-2 text-sm text-neutral-500">Use your platform admin account.</p>

            <form className="mt-8 space-y-4" onSubmit={handleSubmit} autoComplete="on">
              <label className="block">
                <span className="mb-2 block text-sm font-medium">Email</span>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange("email")}
                    autoComplete="username"
                    placeholder="Email"
                    className="w-full rounded-2xl border border-neutral-200 bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-black focus:ring-4 focus:ring-black/5"
                    required
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium">Password</span>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange("password")}
                    autoComplete="current-password"
                    placeholder="Password"
                    className="w-full rounded-2xl border border-neutral-200 bg-white py-3.5 pl-4 pr-12 text-sm outline-none transition focus:border-black focus:ring-4 focus:ring-black/5"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-1.5 text-neutral-400 hover:text-neutral-700"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </label>

              {errorMessage ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorMessage}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-black px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? "Signing in..." : "Sign in"}
                <ArrowRight className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
