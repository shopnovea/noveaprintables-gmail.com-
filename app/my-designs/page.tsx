
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import type { User } from "@supabase/supabase-js";

type Design = {
  id: string;
  title: string;
  product_type: string | null;
  updated_at: string;
};

export default function MyDesigns() {
  const [user, setUser] = useState<User | null>(null);
  const [designs, setDesigns] = useState<Design[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [register, setRegister] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(
      () => setCooldown(c => Math.max(0, c - 1)),
      1000
    );

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    setDesigns([]);
    if (!user) return;

    let active = true;

    async function loadDesigns() {
      const { data, error } = await supabase
        .from("saved_designs")
        .select("id, title, product_type, updated_at")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });

      if (!active) return;

      if (error) {
        setMessage(error.message);
      } else {
        setDesigns(data || []);
      }
    }

    loadDesigns();

    return () => {
      active = false;
    };
  }, [user]);

  async function authenticate(e: React.FormEvent) {
    e.preventDefault();

    if (busy || cooldown > 0) return;

    setMessage("");

    if (register && password.length < 8) {
      setMessage("Your password must contain at least 8 characters.");
      return;
    }

    if (register && password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      if (register) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo:
              window.location.origin + "/my-designs",
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage("Your account is ready!");
        } else {
          setEmailSent(true);
          setCooldown(60);
        }
      } else {
        const { error } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (error) throw error;
      }

      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);

    } catch (error) {
      const detail =
        error instanceof Error
          ? error.message
          : "Unable to continue. Please try again.";

      if (/seconds|rate limit|too many requests/i.test(detail)) {
        const seconds = detail.match(/(\d+)\s*seconds?/i);

        setCooldown(seconds ? Number(seconds[1]) : 60);

        setMessage(
          "Please check your inbox for a confirmation email before trying again. For your security, another request may be temporarily unavailable."
        );
      } else if (/email not confirmed/i.test(detail)) {
        setMessage(
          "Please confirm your email address before signing in. Check your inbox and spam or junk folder."
        );
      } else {
        setMessage(detail);
      }
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setRegister(!register);
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setEmailSent(false);
    setShowPassword(false);
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    setDesigns([]);
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setEmailSent(false);
    setRegister(false);
    setShowPassword(false);
  }

  async function deleteDesign(id: string) {
    if (!user || !window.confirm("Delete this saved design?")) {
      return;
    }

    const { error } = await supabase
      .from("saved_designs")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setDesigns(previous =>
      previous.filter(design => design.id !== id)
    );

    setMessage("Design deleted.");
  }

  return (
    <main className="my-designs">
      <div className="design-container">

        <Link href="/creative-studio" className="back">
          ← Back to Creative Studio
        </Link>

        <header>
          <p className="brand">NOVÉA ODELIS</p>
          <h1>My Designs</h1>
          <p>Your creativity. Your collection. Your space.</p>
        </header>

        {loading ? (
          <p className="center">Loading your account...</p>
        ) : !user ? (
          <section className="account-card">

            {emailSent ? (
              <div className="confirmation">
                <div className="mail-icon">✉</div>

                <h2>Check Your Email</h2>

                <p>
                  Your registration request has been received.
                </p>

                <p>
                  If confirmation is required, look for an
                  email at:
                </p>

                <p className="email-address">
                  <strong>{email}</strong>
                </p>

                <p>
                  Click the confirmation link in your email
                  to activate your account.
                </p>

                <p>
                  Can't find it? Check your spam or junk folder.
                </p>

                <button
                  className="primary"
                  onClick={() => {
                    setEmailSent(false);
                    setRegister(false);
                    setMessage("");
                  }}
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <>
                <h2>
                  {register
                    ? "Create Your Account"
                    : "Welcome Back"}
                </h2>

                <p>
                  {register
                    ? "Save your creations and access them anytime."
                    : "Sign in to access your personal collection."}
                </p>

                <form onSubmit={authenticate}>

                  <label htmlFor="email">
                    Email address
                  </label>

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />

                  <label htmlFor="password">
                    Password
                  </label>

                  <div className="password-field">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        register
                          ? "new-password"
                          : "current-password"
                      }
                      minLength={register ? 8 : undefined}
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

                  {register && (
                    <>
                      <div className="password-help">
                        <strong>Password requirements:</strong>

                        <p>
                          {password.length >= 8 ? "✓" : "○"}
                          {" "}At least 8 characters
                        </p>
                      </div>

                      <label htmlFor="confirm-password">
                        Confirm password
                      </label>

                      <input
                        id="confirm-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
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
                    </>
                  )}

                  <button
                    className="primary"
                    disabled={
                      busy ||
                      cooldown > 0 ||
                      (register &&
                        (password.length < 8 ||
                         password !== confirmPassword))
                    }
                  >
                    {busy
                      ? "Please wait..."
                      : cooldown > 0
                        ? `Try again in ${cooldown}s`
                        : register
                          ? "Create Account"
                          : "Sign In"}
                  </button>

                </form>

                {register && (
                  <div className="email-notice">
                    <strong>✉ Email verification required</strong>

                    <p>
                      After creating your account, check
                      your inbox for a confirmation email.
                      Click the link to activate your account.
                    </p>

                    <p>
                      Remember to check your spam or junk folder.
                    </p>
                  </div>
                )}

                {!register && (
                  <p className="recovery-note">
                    Password recovery coming soon.
                  </p>
                )}

                <button
                  className="text-button"
                  onClick={switchMode}
                  disabled={busy}
                >
                  {register
                    ? "Already have an account? Sign in"
                    : "New to NOVÉA? Create an account"}
                </button>
              </>
            )}

            {message && (
              <p className="message" role="status">
                {message}
              </p>
            )}

          </section>
        ) : (
          <>
            <section className="account-bar">
              <div>
                <strong>Welcome to your creative space!</strong>
                <p>{user.email}</p>
              </div>

              <button className="secondary" onClick={signOut}>
                Sign Out
              </button>
            </section>

            <div className="section-heading">
              <h2>Your Saved Designs</h2>

              <Link href="/creative-studio" className="primary">
                + Create New Design
              </Link>
            </div>

            {designs.length === 0 ? (
              <section className="empty">
                <h2>Your collection starts here</h2>
                <p>No saved designs yet.</p>

                <p>
                  Explore Creative Studio and create
                  something uniquely yours.
                </p>

                <Link href="/creative-studio" className="primary">
                  Explore Creative Studio
                </Link>
              </section>
            ) : (
              <div className="design-grid">
                {designs.map(design => (
                  <article className="design-card" key={design.id}>

                    <div className="design-placeholder">
  Your Creation
</div>

{design.product_type === "creative-studio" && (
  <Link
    href={`/creative-studio/editor?saved=${design.id}`}
    className="primary"
    style={{
      width: "100%",
      marginTop: 12
    }}
  >
    Edit Design
  </Link>
)}

                    <h3>{design.title}</h3>

                    <p>
                      {design.product_type || "Creative Studio"}
                    </p>

                    <p>
                      Updated{" "}
                      {new Date(
                        design.updated_at
                      ).toLocaleDateString()}
                    </p>

                    <button
                      className="secondary"
                      onClick={() => deleteDesign(design.id)}
                    >
                      Delete Design
                    </button>

                  </article>
                ))}
              </div>
            )}

            {message && (
              <p className="message" role="status">
                {message}
              </p>
            )}
          </>
        )}

      </div>

      <style>{`
        .my-designs {
          min-height: 80vh;
          background: #FCF5EB;
          color: #602840;
          padding: 28px 20px 60px;
          font-family: Arial, sans-serif;
        }

        .my-designs .design-container {
          max-width: 1100px;
          margin: auto;
        }

        .my-designs header {
          text-align: center;
          margin: 35px 0;
        }

        .my-designs h1 {
          font-size: 38px;
          margin: 12px 0;
        }

        .my-designs .brand {
          letter-spacing: 3px;
          font-size: 13px;
        }

        .my-designs .back {
          color: #602840;
        }

        .my-designs .account-card {
          max-width: 440px;
          margin: auto;
          background: white;
          padding: 30px;
          border-radius: 18px;
          border: 1px solid #E8DAC6;
        }

        .my-designs .account-card h2,
        .my-designs .account-card > p {
          text-align: center;
        }

        .my-designs .account-card label {
          display: block;
          margin: 18px 0 8px;
          font-weight: 600;
        }

        .my-designs .account-card input {
          width: 100%;
          box-sizing: border-box;
          padding: 13px;
          border: 1px solid #D6C7BC;
          border-radius: 9px;
          font-size: 16px;
          color: #602840;
        }

        .my-designs .password-field {
          position: relative;
        }

        .my-designs .password-field input {
          padding-right: 70px;
        }

        .my-designs .password-toggle {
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

        .my-designs .password-help {
          font-size: 13px;
          line-height: 1.6;
          margin: 10px 0;
        }

        .my-designs .password-help p {
          margin: 5px 0;
        }

        .my-designs .email-notice {
          background: #BFD3E3;
          padding: 16px;
          border-radius: 12px;
          margin-top: 20px;
          font-size: 14px;
          line-height: 1.6;
        }

        .my-designs .email-notice p {
          margin: 8px 0 0;
        }

        .my-designs .confirmation {
          text-align: center;
          line-height: 1.7;
        }

        .my-designs .mail-icon {
          font-size: 42px;
        }

        .my-designs .email-address {
          overflow-wrap: anywhere;
        }

        .my-designs .primary,
        .my-designs .secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
          padding: 12px 20px;
          min-height: 44px;
          box-sizing: border-box;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          text-decoration: none;
        }

        .my-designs .primary {
          background: #602840;
          color: white;
          border: 0;
        }

        .my-designs .secondary {
          background: white;
          color: #602840;
          border: 1px solid #602840;
        }

        .my-designs .account-card .primary {
          width: 100%;
          margin-top: 22px;
        }

        .my-designs .text-button {
          display: block;
          margin: 18px auto 0;
          border: 0;
          background: transparent;
          color: #602840;
          text-decoration: underline;
          cursor: pointer;
          font-size: 14px;
        }

        .my-designs .recovery-note {
          font-size: 13px;
          color: #806775;
          text-align: center;
        }

        .my-designs .account-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
          background: #BFD3E3;
          padding: 22px;
          border-radius: 16px;
        }

        .my-designs .account-bar p {
          margin: 8px 0 0;
          overflow-wrap: anywhere;
        }

        .my-designs .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin: 30px 0 15px;
        }

        .my-designs .empty {
          background: white;
          padding: 40px 20px;
          border-radius: 18px;
          text-align: center;
        }

        .my-designs .empty .primary {
          margin-top: 12px;
        }

        .my-designs .design-grid {
          display: grid;
          grid-template-columns:
            repeat(auto-fit, minmax(220px, 1fr));
          gap: 20px;
        }

        .my-designs .design-card {
          background: white;
          padding: 18px;
          border-radius: 16px;
          border: 1px solid #E8DAC6;
        }

        .my-designs .design-placeholder {
          background: #EADCE5;
          aspect-ratio: 1;
          display: grid;
          place-items: center;
          border-radius: 10px;
        }

        .my-designs .message {
          max-width: 650px;
          margin: 20px auto;
          padding: 15px;
          background: #F4EFE8;
          border-radius: 10px;
          text-align: center;
          overflow-wrap: anywhere;
          line-height: 1.6;
        }

        .my-designs .center {
          text-align: center;
        }

        .my-designs button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        @media (max-width: 600px) {
          .my-designs h1 {
            font-size: 30px;
          }

          .my-designs .account-card {
            padding: 22px;
          }

          .my-designs .section-heading .primary {
            width: 100%;
          }
        }
      `}</style>
    </main>
  );
}
