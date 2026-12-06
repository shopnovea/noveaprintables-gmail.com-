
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
  thumbnail?: string | null;
};

export default function MyDesigns() {
  const [user, setUser] = useState<User | null>(null);
  const [designs, setDesigns] = useState<Design[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [register, setRegister] = useState(false);
  const [recover, setRecover] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [designsLoading, setDesignsLoading] = useState(false);
  const [designsError, setDesignsError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [deleting, setDeleting] = useState<string | null>(null);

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
    setDesignsError("");

    if (!user) {
      setDesignsLoading(false);
      return;
    }

    let active = true;
    setDesignsLoading(true);

    async function loadDesigns() {
      const { data, error } = await supabase
        .from("saved_designs")
        .select(
          "id, title, product_type, updated_at, thumbnail:design_data->>thumbnail"
        )
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });

      if (!active) return;

      if (error) {
        setDesignsError(
          "Unable to load your saved designs. Please refresh the page."
        );
      } else {
        setDesigns((data || []) as Design[]);
      }

      setDesignsLoading(false);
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
      setMessage(
        "Your password must contain at least 8 characters."
      );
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
          "Please wait before trying again. If you are creating an account, check your inbox for a confirmation email."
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

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    if (busy || cooldown > 0) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: "https://noveaodelis.com/reset-password" }
      );
      if (error) throw error;
      setResetSent(true);
      setCooldown(60);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "";
      if (/seconds|rate limit|too many requests/i.test(detail)) {
        const seconds = detail.match(/(\d+)\s*seconds?/i);
        setCooldown(seconds ? Math.max(1, Number(seconds[1])) : 60);
        setMessage("Please wait before requesting another email. Check your inbox and spam folder.");
      } else {
        setMessage("Unable to request a reset right now. Please try again later.");
      }
    } finally {
      setBusy(false);
    }
  }

  function returnToSignIn() {
    setRecover(false);
    setResetSent(false);
    setRegister(false);
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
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
    if (!user || deleting) return;

    if (!window.confirm(
      "Permanently delete this saved design?"
    )) {
      return;
    }

    setDeleting(id);
    setMessage("");

    try {
      const { error } = await supabase
        .from("saved_designs")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;

      setDesigns(previous =>
        previous.filter(design => design.id !== id)
      );

      setMessage("Design deleted.");

    } catch {
      setMessage(
        "Unable to delete this design. Please try again."
      );
    } finally {
      setDeleting(null);
    }
  }

  function categoryName(type: string | null) {
    const names: Record<string, string> = {
      "creative-studio": "Creative Studio",
      "mouse-pad": "Mouse Pad",
      "magnet": "Magnet",
      "puzzle": "Puzzle",
      "tote-bag": "Tote Bag",
      "car-coaster": "Car Coaster",
      "sticker": "Sticker",
    };

    return names[type || "creative-studio"] ||
      type ||
      "Creative Studio";
  }

  function editLink(design: Design) {
    if (design.product_type === "mouse-pad") {
      return `/creative-studio/products/mouse-pad?saved=${encodeURIComponent(design.id)}`;
    }

    if (
      !design.product_type ||
      design.product_type === "creative-studio"
    ) {
      return `/creative-studio/editor?saved=${encodeURIComponent(design.id)}`;
    }

    return null;
  }

  function validThumbnail(value?: string | null) {
    return !!value &&
      /^data:image\/(png|jpeg|webp);base64,/i.test(value);
  }

  return (
    <main className="my-designs">
      <div className="design-container">

        <nav className="designs-topbar" aria-label="My Designs navigation">
          <Link href="/" className="designs-logo">NOVÉA<span>.</span><small>ODELIS</small></Link>
          <div className="designs-navlinks">
            <Link href="/creative-studio">Creative Studio</Link>
            <Link href="/creative-studio/products">Shop Gifts</Link>
            <Link href="/my-designs" className="current" aria-current="page">My Designs</Link>
          </div>
        </nav>

        <header className="designs-hero">
          <p className="brand">YOUR CREATIVE SPACE / NOVÉA ODELIS</p>
          <h1>My Designs<span>.</span></h1>
          <p>All your ideas, saved in one place. Come back, keep creating, and make something yours.</p>
        </header>

        {loading ? (
          <p className="center">Loading your account...</p>
        ) : !user ? (
          <section className="account-card">

            {recover ? (
              resetSent ? (
                <div className="confirmation">
                  <div className="mail-icon">✉</div>
                  <h2>Check Your Email</h2>
                  <p>If an account exists for this email address, you should receive a password reset link.</p>
                  <p className="email-address"><strong>{email}</strong></p>
                  <p>Follow the link to choose a new password. Check your spam or junk folder too.</p>
                  <button className="primary" onClick={returnToSignIn}>Return to Sign In</button>
                </div>
              ) : (
                <>
                  <h2>Forgot Password?</h2>
                  <p>Enter your account email address to request a password reset link.</p>
                  <form onSubmit={requestReset}>
                    <label htmlFor="reset-email">Email address</label>
                    <input id="reset-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required disabled={busy} />
                    <button className="primary" disabled={busy || cooldown > 0}>
                      {busy ? "Sending..." : cooldown > 0 ? `Try again in ${cooldown}s` : "Send Reset Link"}
                    </button>
                  </form>
                  <button className="text-button" onClick={returnToSignIn} disabled={busy}>Return to Sign In</button>
                </>
              )
            ) : emailSent ? (
              <div className="confirmation">

                <div className="mail-icon">✉</div>

                <h2>Check Your Email</h2>

                <p>
                  Your registration request has been received.
                </p>

                <p>
                  Look for a confirmation email at:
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

                  {!register && (
                    <button type="button" className="text-button" disabled={busy} onClick={() => {
                      setRecover(true);
                      setResetSent(false);
                      setMessage("");
                      setPassword("");
                      setConfirmPassword("");
                      setShowPassword(false);
                    }}>Forgot Password?</button>
                  )}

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

                    <strong>
                      ✉ Email verification required
                    </strong>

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
                <strong>
                  Welcome to your creative space!
                </strong>
                <p>{user.email}</p>
              </div>

              <div className="account-actions">
                <Link href="/my-orders" className="primary">
                  My Orders
                </Link>
                <button className="secondary" onClick={signOut}>
                  Sign Out
                </button>
              </div>

            </section>

            <div className="section-heading">

              <div>
                <h2>Your Saved Designs</h2>

                {!designsLoading && !designsError && (
                  <p className="design-count">
                    {designs.length}
                    {" "}
                    {designs.length === 1
                      ? "saved design"
                      : "saved designs"}
                  </p>
                )}
              </div>

              <Link
                href="/creative-studio"
                className="primary"
              >
                + Create New Design
              </Link>

            </div>

            {designsLoading ? (
              <p className="center">
                Loading your saved designs...
              </p>
            ) : designsError ? (
              <p className="message" role="alert">
                {designsError}
              </p>
            ) : designs.length === 0 ? (
              <section className="empty">

                <h2>Your collection starts here</h2>

                <p>No saved designs yet.</p>

                <p>
                  Explore Creative Studio and create
                  something uniquely yours.
                </p>

                <Link
                  href="/creative-studio"
                  className="primary"
                >
                  Explore Creative Studio
                </Link>

              </section>
            ) : (
              <div className="design-grid">

                {designs.map(design => {
                  const href = editLink(design);

                  const preview = (
                    <div className="design-preview">

                      {validThumbnail(design.thumbnail) ? (
                        <img
                          src={design.thumbnail!}
                          alt={design.title}
                          loading="lazy"
                        />
                      ) : (
                        <div className="preview-empty">

                          <span className="preview-icon">
                            ✎
                          </span>

                          <strong>
                            Preview not yet available
                          </strong>

                          <span>
                            {href
                              ? "Open and save your design to create a preview."
                              : "Artwork preview unavailable."}
                          </span>

                        </div>
                      )}

                    </div>
                  );

                  return (
                    <article
                      className="design-card"
                      key={design.id}
                    >

                      {href ? (
                        <Link
                          href={href}
                          className="preview-link"
                          aria-label={`Edit ${design.title}`}
                        >
                          {preview}
                        </Link>
                      ) : preview}

                      <div className="design-details">

                        <h3>
                          {design.title || "Untitled Design"}
                        </h3>

                        <p className="category">
                          {categoryName(design.product_type)}
                        </p>

                        <p className="updated">
                          Updated{" "}
                          {new Date(
                            design.updated_at
                          ).toLocaleDateString()}
                        </p>

                      </div>

                      <div className="design-actions">

                        {href && (
                          <Link
                            href={href}
                            className="primary"
                          >
                            Edit Design
                          </Link>
                        )}

                        <button
                          className="delete-button"
                          disabled={deleting !== null}
                          onClick={() => deleteDesign(design.id)}
                        >
                          {deleting === design.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>

                      </div>

                    </article>
                  );
                })}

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
      <footer className="designs-contact-footer">
        <span>© 2026 NOVÉA ODELIS</span>
        <a href="mailto:noveaprintables@gmail.com">Contact Us: noveaprintables@gmail.com</a>
      </footer>

      <style>{`
        .my-designs .designs-contact-footer { max-width:1240px; margin:64px auto 0; padding:25px 0 0; border-top:1px solid #DCE4EB; display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px 28px; color:#566578; font-size:.88rem; }
        .my-designs .designs-contact-footer a { color:#3E57D2; font-weight:800; overflow-wrap:anywhere; text-decoration:underline; text-underline-offset:3px; }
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
          margin: 25px 0 30px;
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
          border-radius: 10px;
          padding: 12px 18px;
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
          padding: 18px 22px;
          border-radius: 14px;
        }

        .my-designs .account-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px;
        }

        .my-designs .account-bar p {
          margin: 6px 0 0;
          overflow-wrap: anywhere;
        }

        .my-designs .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin: 30px 0 20px;
        }

        .my-designs .section-heading h2 {
          margin: 0 0 5px;
        }

        .my-designs .design-count {
          font-size: 14px;
          color: #806775;
          margin: 0;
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
            repeat(3, minmax(0, 1fr));
          gap: 20px;
          align-items: stretch;
        }

        .my-designs .design-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          background: white;
          padding: 14px;
          border-radius: 14px;
          border: 1px solid #E8DAC6;
          box-sizing: border-box;
        }

        .my-designs .preview-link {
          display: block;
          text-decoration: none;
          color: inherit;
        }

        .my-designs .design-preview {
          background: #F4EFE8;
          aspect-ratio: 1;
          width: 100%;
          max-height: 300px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 9px;
          overflow: hidden;
        }

        .my-designs .design-preview img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
        }

        .my-designs .preview-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 10px;
          padding: 18px;
          font-size: 13px;
          color: #806775;
          line-height: 1.5;
        }

        .my-designs .preview-icon {
          font-size: 34px;
          color: #602840;
        }

        .my-designs .design-details {
          flex: 1;
          padding: 4px 2px;
        }

        .my-designs .design-details h3 {
          font-size: 19px;
          margin: 12px 0 7px;
          overflow-wrap: anywhere;
        }

        .my-designs .category {
          font-size: 14px;
          margin: 5px 0;
        }

        .my-designs .updated {
          font-size: 12px;
          color: #806775;
          margin: 7px 0 14px;
        }

        .my-designs .design-actions {
          display: flex;
          gap: 8px;
          align-items: stretch;
          margin-top: auto;
        }

        .my-designs .design-actions .primary {
          flex: 1;
          font-size: 14px;
          padding: 10px 12px;
        }

        .my-designs .delete-button {
          background: white;
          color: #602840;
          border: 1px solid #D6C7BC;
          border-radius: 10px;
          padding: 10px 14px;
          min-height: 44px;
          font-size: 13px;
          cursor: pointer;
        }

        .my-designs .delete-button:hover {
          background: #F4EFE8;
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

        .my-designs button:focus-visible,
        .my-designs a:focus-visible {
          outline: 3px solid #BFD3E3;
          outline-offset: 3px;
        }

        @media (max-width: 850px) {
          .my-designs .design-grid {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }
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

        @media (max-width: 480px) {
          .my-designs .design-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .my-designs .design-card {
            width: 100%;
            max-width: 350px;
            margin-inline: auto;
          }
        }


        /* Modern NOVÉA account and saved-artwork theme */
        body:has(.my-designs) { margin: 0; background: #F8F9F7; }
        .my-designs {
          --ink: #172333;
          --blue: #4B65F5;
          --lime: #D9FC71;
          --muted: #5C6978;
          --line: #DFE5EB;
          background: #F8F9F7;
          color: var(--ink);
          padding: 0 4% 100px;
          min-height: 100vh;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 16px;
          line-height: 1.6;
        }
        .my-designs *, .my-designs *::before, .my-designs *::after { box-sizing: border-box; }
        .my-designs .design-container { max-width: 1240px; }
        .my-designs a { color: inherit; text-decoration: none; }
        .my-designs .designs-topbar {
          display: flex;
          gap: 24px;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          padding: 24px 0;
        }
        .my-designs .designs-logo {
          font-weight: 900;
          font-size: 2.12rem;
          letter-spacing: -.08em;
          line-height: 1;
          white-space: nowrap;
        }
        .my-designs .designs-logo span, .my-designs .designs-hero h1 span { color: var(--blue); }
        .my-designs .designs-logo small { font-size: .5rem; letter-spacing: .2em; margin-left: 9px; }
        .my-designs .designs-navlinks { display: flex; align-items: center; flex-wrap: wrap; gap: 15px 26px; font-size: .88rem; font-weight: 800; }
        .my-designs .designs-navlinks a:hover { color: var(--blue); }
        .my-designs .designs-navlinks a.current { border-bottom: 3px solid var(--blue); padding: 9px 0; }
        .my-designs header.designs-hero {
          background: #172333;
          color: #fff;
          text-align: left;
          padding: clamp(35px, 5vw, 68px) clamp(25px, 5vw, 64px);
          border-radius: 17px;
          margin: 11px 0 35px;
          position: relative;
          isolation: isolate;
          overflow: hidden;
        }
        .my-designs header.designs-hero::after {
          content: "";
          position: absolute;
          height: 260px;
          width: 260px;
          border-radius: 50%;
          border: 60px solid #4B65F5;
          opacity: .28;
          right: -110px;
          top: -130px;
          z-index: -1;
        }
        .my-designs header.designs-hero .brand {
          font-size: .73rem;
          letter-spacing: .17em;
          font-weight: 900;
          color: var(--lime);
          margin: 0 0 14px;
        }
        .my-designs header.designs-hero h1 {
          color: white;
          font-size: clamp(2.75rem, 6vw, 5rem);
          letter-spacing: -.07em;
          line-height: 1.05;
          font-weight: 900;
          margin: 0 0 16px;
        }
        .my-designs header.designs-hero > p:last-child {
          color: #D7E1EA;
          margin: 0;
          max-width: 650px;
          line-height: 1.65;
          font-size: 1.05rem;
        }
        .my-designs .account-card {
          max-width: 480px;
          border: 1px solid var(--line);
          border-radius: 15px;
          padding: 35px;
          box-shadow: 0 16px 35px #1723330D;
        }
        .my-designs .account-card h2 {
          letter-spacing: -.05em;
          font-weight: 900;
          font-size: clamp(1.55rem, 2.5vw, 2rem);
        }
        .my-designs .account-card > p { color: var(--muted); }
        .my-designs .account-card label { font-size: .91rem; color: #354457; font-weight: 800; }
        .my-designs .account-card input {
          border: 1px solid #BECBD5;
          border-radius: 9px;
          background: #FBFCFE;
          color: var(--ink);
          min-height: 48px;
        }
        .my-designs .account-card input:focus { border-color: var(--blue); outline: 2px solid #4B65F539; }
        .my-designs .password-toggle { color: var(--blue); }
        .my-designs .primary {
          background: var(--lime);
          color: var(--ink);
          border: 1px solid #C7E870;
          border-radius: 10px;
          font-weight: 900;
          transition: filter .2s ease;
        }
        .my-designs .primary:hover { filter: brightness(.95); }
        .my-designs .secondary {
          color: var(--ink);
          background: white;
          border: 1px solid #BFCBD5;
          font-weight: 800;
        }
        .my-designs .text-button { color: var(--blue); font-weight: 800; }
        .my-designs .email-notice {
          background: #EBF0FF;
          border: 1px solid #C7D4F7;
          border-radius: 10px;
        }
        .my-designs .account-bar {
          background: #EBF0FF;
          border: 1px solid #CBD6F7;
          border-radius: 14px;
          padding: 21px 25px;
        }
        .my-designs .account-bar strong { font-weight: 900; letter-spacing: -.02em; }
        .my-designs .account-bar p { color: #52627A; }
        .my-designs .section-heading { margin: 40px 0 24px; }
        .my-designs .section-heading h2 {
          letter-spacing: -.05em;
          line-height: 1.15;
          font-size: clamp(1.6rem, 3vw, 2.3rem);
          font-weight: 900;
        }
        .my-designs .design-count, .my-designs .updated { color: var(--muted); }
        .my-designs .design-card {
          background: #fff;
          border: 1px solid var(--line);
          border-radius: 15px;
          padding: 14px;
          box-shadow: 0 10px 20px #17233308;
          transition: transform .2s ease, border-color .2s ease;
        }
        .my-designs .design-card:hover { transform: translateY(-3px); border-color: #A8B7F8; }
        .my-designs .design-preview { background: #F1F4F9; border-radius: 10px; }
        .my-designs .design-details h3 { font-weight: 900; letter-spacing: -.03em; color: var(--ink); }
        .my-designs .category { color: var(--blue); font-weight: 800; }
        .my-designs .preview-icon { color: var(--blue); }
        .my-designs .preview-empty { color: #637389; }
        .my-designs .delete-button {
          background: white;
          border: 1px solid #CDD6DF;
          color: #5E2C3A;
          border-radius: 10px;
          font-weight: 800;
        }
        .my-designs .delete-button:hover { background: #FFF0F0; }
        .my-designs .empty {
          border: 1px dashed #B2C1D1;
          border-radius: 15px;
          padding: 45px 20px;
        }
        .my-designs .empty h2 { letter-spacing: -.04em; }
        .my-designs .message { background: #EBF0FF; border: 1px solid #CCD7F6; }
        .my-designs button:focus-visible, .my-designs a:focus-visible {
          outline: 3px solid var(--blue);
          outline-offset: 4px;
        }
        @media (max-width: 640px) {
          .my-designs { padding: 0 5% 75px; }
          .my-designs .designs-topbar { padding: 18px 0; }
          .my-designs .designs-logo { font-size: 1.88rem; }
          .my-designs .designs-navlinks { width: 100%; gap: 10px 19px; font-size: .8rem; }
          .my-designs header.designs-hero { padding: 34px 22px; margin: 10px 0 28px; }
          .my-designs .account-card { padding: 24px; }
          .my-designs .account-actions { width: 100%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .my-designs .primary, .my-designs .design-card { transition: none!important; }
        }

      `}</style>
    </main>
  );
}
