import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth.store";
import apiClient from "@/services/axios";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [email, setEmail] = useState("admin@factory.com");
  const [password, setPassword] = useState("password");
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    
    try {
      const response = await apiClient.post("/auth/login", { email, password });
      const { user, token } = response.data.data;
      login(user, token);
      navigate("/planning/center");
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.error || "Login failed. Please check your credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col gap-8"
    >
      {/* Brand header with DASA logo */}
      <div className="flex items-center gap-3 pb-3 border-b border-border/40">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-amber-500/20 border border-amber-500/30 flex items-center justify-center p-1.5 shadow-md shadow-amber-500/10">
          <img src="/dasa-mark.png" alt="DASA Tech" className="w-full h-full object-contain drop-shadow" />
        </div>
        <div>
          <div className="text-xl font-black font-mono tracking-wider bg-gradient-to-r from-amber-400 via-orange-300 to-amber-200 bg-clip-text text-transparent uppercase">
            TEXNEX
          </div>
          <div className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
            Smart Garments • <span className="text-amber-500 font-semibold">Powered by DASA</span>
          </div>
        </div>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-muted-foreground text-sm mt-1">Sign in to &quot;TEXNEX&quot; Smart Garments ERP</p>
      </div>

      <form onSubmit={handleLogin} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-email" className="text-sm font-medium">Email</label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 rounded-lg border bg-muted/50 px-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
            placeholder="admin@factory.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-password" className="text-sm font-medium">Password</label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 rounded-lg border bg-muted/50 px-3 pr-10 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="rounded border" defaultChecked />
            <span className="text-muted-foreground">Remember me</span>
          </label>
          <a href="#" className="text-primary hover:underline">Forgot password?</a>
        </div>

        {error && <div className="text-sm text-red-500">{error}</div>}

        <Button type="submit" className="h-10 gap-2 w-full" disabled={isLoading}>
          {isLoading ? (
            <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <LogIn className="w-4 h-4" />
          )}
          {isLoading ? "Signing in..." : "Sign In"}
        </Button>
      </form>

      <div className="flex flex-col items-center gap-2 text-center pt-2">
        <p className="text-xs text-muted-foreground">
          Demo credentials: <span className="font-mono text-foreground font-semibold">admin@factory.com</span> / <span className="font-mono text-foreground font-semibold">password</span>
        </p>
        <div className="flex items-center gap-1.5 text-[11px] text-amber-500/80 font-semibold tracking-wide">
          <img src="/dasa-mark.png" alt="DASA" className="w-3.5 h-3.5 object-contain" />
          <span>Powered by DASA Tech Software Solutions</span>
        </div>
      </div>
    </motion.div>
  );
}
