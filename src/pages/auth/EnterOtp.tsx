import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { ArrowRight } from "iconoir-react";
import { Button } from "@/components/ui/button";
import API from "@/services/api";
import axios from "axios";

const EnterOtp = () => {
  const navigate = useNavigate();
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(120);
  const email = localStorage.getItem("resetEmail");
  const [resetToken, setResetToken] = useState(localStorage.getItem("resetToken"));

  // ⏳ Timer
  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const formatTime = () => {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!otp) {
      setError("OTP is required");
      return;
    }

    if (otp.length !== 6) {
      setError("OTP must be 6 digits");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await API.post(
        "/verify-otp",
        {
          email,
          otp,
        },
        {
          headers: {
            Authorization: `Bearer ${resetToken}`,
          },
        },
      );

      if (response.data.success) {
        // ✅ Save changePasswordToken for use in CreateNewPassword
        const changePasswordToken = response.data.data.changePasswordToken;
        localStorage.setItem("changePasswordToken", changePasswordToken);

        navigate("/create-new-password");
      } else {
        setError(response.data.message);
      }
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(error.response?.data?.message || "Invalid OTP");
      } else {
        setError("Something went wrong");
      }
    } finally {
      setLoading(false);
      setOtp("")
    }
  };

const handleResend = async () => {
  if (timeLeft > 0) return;

  try {
    const response = await API.get(
      "/resend-otp",
      {
        headers: {
          Authorization: `Bearer ${resetToken}`,
        },
      },
    );

    if (response.data.success) {
      const newToken = response.data.data.resetToken;
      localStorage.setItem("resetToken", newToken);
      setResetToken(newToken);
      setTimeLeft(120);
      setOtp(""); 
      setError("");
    }
  } catch (error) {
    console.log(error);
    setError("Failed to resend OTP. Please try again.");
  }
};

  return (
    <div>
      <div className="mb-4 text-center flex flex-col gap-2">
        <h2 className="text-3xl font-bold capitalize leading-[46px] text-center text-[#1f1f1f]">
          Enter OTP
        </h2>
        <p className="text-paragraph text-base font-normal max-w-[350px] w-full m-auto">
          Enter the one-time code sent to your registered email address.
        </p>
      </div>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="relative max-w-72 w-full m-auto">
          <Input
            type="number"
            placeholder="123456"
            maxLength={6}
            value={otp}
            onChange={(e) => {
              setOtp(e.target.value);
              setError("");
            }}
            className="text-center"
          />

          {error && (
            <p className="text-red-500 text-sm mt-2 text-center">{error}</p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Verifying..." : "Continue"}
          {!loading && <ArrowRight className="w-5 h-5" />}
        </Button>

        <div className="text-center">
          <p className="text-paragraph text-sm font-normal leading-[22px] flex flex-wrap justify-center gap-x-1">
            Haven't received it?{" "}
            <button
              type="button"
              onClick={handleResend}
              disabled={timeLeft > 0}
              className={`text-paragraph text-sm font-normal leading-[22px] {timeLeft > 0 ? cursor-not-allowed :cursor-pointer} ${
                timeLeft > 0 ? "no-underline" : "underline"
              }`}
            >
              {timeLeft > 0 ? "Resend in" : "Resend"}
            </button>{" "}
            {timeLeft > 0 && (
              <span className="text-[#1f1f1f] text-sm font-medium leading-[22px]">
                {formatTime()} sec
              </span>
            )}
          </p>
        </div>
      </form>
    </div>
  );
};

export default EnterOtp;
