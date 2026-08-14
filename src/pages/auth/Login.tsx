import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Lock, Eye, EyeClosed, MailOpen, ArrowRight } from "iconoir-react";
import { Button } from "@/components/ui/button";
import API from "@/services/api";
import axios from "axios";
import { getDefaultAuthenticatedPath, setAuthData } from "@/utils/auth";

const Login = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setErrorMsg("Email is required");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setErrorMsg("Please enter a valid email address");
      return;
    }

    if (!password) {
      setErrorMsg("Password is required");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const response = await API.post("/admin-login", {
        email: trimmedEmail,
        password,
      });

      if (response.data.success) {
        const { accessToken, admin } = response.data.data;

        setAuthData(accessToken, admin);

        navigate(getDefaultAuthenticatedPath(), { replace: true });
      }
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setErrorMsg(error.response?.data?.message || "Login Failed");
      } else {
        setErrorMsg("Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-3xl font-bold capitalize leading-[46px] text-center mb-[30px] text-[#1f1f1f]">
        Login
      </h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Email Field */}
        <div className="relative">
          <MailOpen
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-input-888"
            strokeWidth={0.9}
          />
          <Input
            type="email"
            placeholder="Email Address"
            className="pl-12"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrorMsg("");
            }}
          />
        </div>

        {/* Password Field */}
        <div className="relative">
          <Lock
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-input-888"
            strokeWidth={0.9}
          />
          <Input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            className="pl-12 pr-10"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setErrorMsg("");
            }}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-input-888 hover:text-dark-bg"
          >
            {showPassword ? (
              <EyeClosed className="w-4 h-4" strokeWidth={0.9} />
            ) : (
              <Eye className="w-4 h-4" strokeWidth={0.9} />
            )}
          </button>
        </div>
        {errorMsg && <p className="text-red-500 text-sm text-center">{errorMsg}</p>}
        <div className="mt-[-6px] text-right ">
          <Link
            to="/forgot-password"
            className=" text-paragraph text-sm font-normal leading-[22px] ml-auto"
          >
            Forgot Password?
          </Link>
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
          {!loading && <ArrowRight className="w-5 h-5" />}
        </Button>
      </form>
    </div>
  );
};

export default Login;
