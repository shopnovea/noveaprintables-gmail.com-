
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY" && session) {
          setAuthorized(true);
          setLoading(false);
          setMessage("");
        }

        if (event === "SIGNED_OUT") {
          setAuthorized(false);
        }
      });

    const timer = window.setTimeout(() => {
      setLoading(false);
    }, 2500);

    return () => {
      subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();

    if (!authorized || busy) return;

    setMessage("");

    if (password.length < 8) {
      setMessage(
        "Your password must contain at least 8 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);

      const { error: signOutError } =
        await supabase.auth.signOut();

      if (signOutError) {
        setMessage(
          "Your password was changed, but automatic sign out was unsuccessful."
        );
      }

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to reset your password. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="reset-page">

      <div className="reset-container">

        <Link href="/" className="back">
          ← Back to Shop
        </Link>

        <header>
          <p className="brand">NOVÉA ODELIS</p>
          <h1>Reset Your Password</h1>
          <p>Welcome back to your creative space.</p>
        </header>

        <section className="reset-card">

          {success ? (
            <div className="center">

              <div className="success-icon">✓</div>

              <h2>Password Updated!</h2>

              <p>
                Your password has been successfully changed.
              </p>

              <p>
                You can now sign in using your new password
                and access your saved designs.
              </p>

              <Link href="/my-designs" className="primary">
                Return to My Designs
              </Link>

            </div>
          ) : loading ? (
            <p className="center">
              Verifying your password reset link...
            </p>
          ) : !authorized ? (
            <div className="center">

              <h2>Reset Link Unavailable</h2>

              <p>
                This password reset link may be invalid,
                expired or already used.
              </p>

              <p>
                Return to My Designs to request a new
                password reset email.
              </p>

              <Link href="/my-designs" className="primary">
                Return to Sign In
              </Link>

            </div>
          ) : (
            <>
              <h2 className="center">
                Create a New Password
              </h2>

              <p className="center">
                Choose a secure password for your NOVÉA account.
              </p>

              <form onSubmit={resetPassword}>

                <label htmlFor="password">
                  New password
                </label>

                <div className="password-field">

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    minLength={8}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>

                </div>

                <div className="password-help">

                  <strong>Password requirements:</strong>

                  <p>
                    {password.length >= 8 ? "✓" : "○"}
                    {" "}At least 8 characters
                  </p>

                </div>

                <label htmlFor="confirm-password">
                  Confirm new password
                </label>

                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={e =>
                    setConfirmPassword(e.target.value)
                  }
                  required
                />

                {confirmPassword && (
                  <p className="password-help">
                    {password === confirmPassword
                      ? "✓ Passwords match"
                      : "Passwords do not match"}
                  </p>
                )}

                <button
                  className="primary"
                  disabled={
                    busy ||
                    password.length < 8 ||
                    password !== confirmPassword
                  }
                >
                  {busy
                    ? "Updating password..."
                    : "Update Password"}
                </button>

              </form>

            </>
          )}

          {message && (
            <p className="message" role="status">
              {message}
            </p>
          )}

        </section>

        <p className="tagline">
          Your creativity. Your collection. Your space. ♡
        </p>

      </div>

      <style>{`
        .reset-page {
          min-height: 85vh;
          background: #FCF5EB;
          color: #602840;
          padding: 28px 20px 60px;
          font-family: Arial, sans-serif;
        }

        .reset-page .reset-container {
          max-width: 1100px;
          margin: auto;
        }

        .reset-page .back {
          color: #602840;
          font-weight: 600;
          text-decoration: none;
        }

        .reset-page header {
          text-align: center;
          margin: 25px 0 30px;
        }

        .reset-page .brand {
          font-size: 13px;
          letter-spacing: 3px;
        }

        .reset-page h1 {
          font-size: clamp(28px, 5vw, 38px);
          margin: 12px 0;
        }

        .reset-page h2 {
          font-size: 23px;
          margin-top: 8px;
        }

        .reset-page .reset-card {
          max-width: 440px;
          margin: auto;
          padding: 30px;
          background: white;
          border: 1px solid #E8DAC6;
          border-radius: 18px;
          box-sizing: border-box;
          line-height: 1.6;
        }

        .reset-page .center {
          text-align: center;
        }

        .reset-page label {
          display: block;
          margin: 18px 0 8px;
          font-weight: 600;
        }

        .reset-page input {
          width: 100%;
          box-sizing: border-box;
          padding: 13px;
          border: 1px solid #D6C7BC;
          border-radius: 9px;
          font-size: 16px;
          color: #602840;
        }

        .reset-page .password-field {
          position: relative;
        }

        .reset-page .password-field input {
          padding-right: 70px;
        }

        .reset-page .password-toggle {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          background: transparent;
          border: 0;
          color: #602840;
          font-weight: 600;
          cursor: pointer;
          padding: 8px;
        }

        .reset-page .password-help {
          background: #F4EFE8;
          padding: 12px;
          border-radius: 9px;
          font-size: 13px;
          margin: 12px 0;
        }

        .reset-page .password-help p {
          margin: 5px 0 0;
        }

        .reset-page .primary {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          min-height: 46px;
          padding: 12px 18px;
          margin-top: 22px;
          background: #602840;
          color: white;
          border: 0;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
          box-sizing: border-box;
        }

        .reset-page button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .reset-page .success-icon {
          display: grid;
          place-items: center;
          width: 65px;
          height: 65px;
          margin: 0 auto 20px;
          background: #E0E6D9;
          border-radius: 50%;
          font-size: 34px;
        }

        .reset-page .message {
          background: #F4EFE8;
          padding: 14px;
          border-radius: 10px;
          text-align: center;
          overflow-wrap: anywhere;
          margin-top: 20px;
        }

        .reset-page .tagline {
          text-align: center;
          font-family: Georgia, serif;
          font-style: italic;
          margin-top: 28px;
        }

        .reset-page a:focus-visible,
        .reset-page button:focus-visible,
        .reset-page input:focus-visible {
          outline: 3px solid #BFD3E3;
          outline-offset: 3px;
        }

        @media (max-width: 600px) {
          .reset-page .reset-card {
            padding: 22px;
          }
        }
      `}</style>

    </main>
  );
}
