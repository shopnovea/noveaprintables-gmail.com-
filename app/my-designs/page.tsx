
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
  const [register, setRegister] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      });

    return () => subscription.unsubscribe();
  }, []);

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
    setBusy(true);
    setMessage("");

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

        setMessage(
          data.session
            ? "Your account is ready!"
            : "Check your email to confirm your account."
        );
      } else {
        const { error } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (error) throw error;
      }

      setPassword("");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to continue. Please try again."
      );
    } finally {
      setBusy(false);
    }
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
  }

  async function resetPassword() {
    if (!email.trim()) {
      setMessage("Enter your email address first.");
      return;
    }

    setMessage(
      "Password recovery will be available once the account recovery page is connected."
    );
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

    setDesigns((previous) =>
      previous.filter((design) => design.id !== id)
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

            <h2>
              {register ? "Create Your Account" : "Welcome Back"}
            </h2>

            <p>
              Sign in to access your personal collection.
            </p>

            <form onSubmit={authenticate}>

              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                autoComplete={
                  register ? "new-password" : "current-password"
                }
                minLength={register ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button className="primary" disabled={busy}>
                {busy
                  ? "Please wait..."
                  : register
                    ? "Create Account"
                    : "Sign In"}
              </button>

            </form>

            {!register && (
              <button
                className="text-button"
                onClick={resetPassword}
              >
                Forgot password?
              </button>
            )}

            <button
              className="text-button"
              onClick={() => {
                setRegister(!register);
                setMessage("");
                setPassword("");
              }}
            >
              {register
                ? "Already have an account? Sign in"
                : "New to NOVÉA? Create an account"}
            </button>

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

              <Link
                href="/creative-studio"
                className="primary"
              >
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

                <Link
                  href="/creative-studio"
                  className="primary"
                >
                  Explore Creative Studio
                </Link>
              </section>
            ) : (
              <div className="design-grid">
                {designs.map((design) => (
                  <article className="design-card" key={design.id}>

                    <div className="design-placeholder">
                      Your Creation
                    </div>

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
          </>
        )}

        {message && (
          <p className="message" role="status">
            {message}
          </p>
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

        .design-container {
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

        .brand {
          letter-spacing: 3px;
          font-size: 13px;
        }

        .back {
          color: #602840;
        }

        .account-card {
          max-width: 440px;
          margin: auto;
          background: white;
          padding: 30px;
          border-radius: 18px;
          border: 1px solid #E8DAC6;
        }

        .account-card h2,
        .account-card > p {
          text-align: center;
        }

        .account-card label {
          display: block;
          margin: 18px 0 8px;
          font-weight: 600;
        }

        .account-card input {
          width: 100%;
          box-sizing: border-box;
          padding: 13px;
          border: 1px solid #D6C7BC;
          border-radius: 9px;
          font-size: 16px;
          color: #602840;
        }

        .primary,
        .secondary {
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

        .primary {
          background: #602840;
          color: white;
          border: 0;
        }

        .secondary {
          background: white;
          color: #602840;
          border: 1px solid #602840;
        }

        .account-card .primary {
          width: 100%;
          margin-top: 22px;
        }

        .text-button {
          display: block;
          margin: 18px auto 0;
          border: 0;
          background: transparent;
          color: #602840;
          text-decoration: underline;
          cursor: pointer;
          font-size: 14px;
        }

        .account-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
          background: #BFD3E3;
          padding: 22px;
          border-radius: 16px;
        }

        .account-bar p {
          margin: 8px 0 0;
          overflow-wrap: anywhere;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin: 30px 0 15px;
        }

        .empty {
          background: white;
          padding: 40px 20px;
          border-radius: 18px;
          text-align: center;
        }

        .empty .primary {
          margin-top: 12px;
        }

        .design-grid {
          display: grid;
          grid-template-columns:
            repeat(auto-fit, minmax(220px, 1fr));
          gap: 20px;
        }

        .design-card {
          background: white;
          padding: 18px;
          border-radius: 16px;
          border: 1px solid #E8DAC6;
        }

        .design-placeholder {
          background: #EADCE5;
          aspect-ratio: 1;
          display: grid;
          place-items: center;
          border-radius: 10px;
        }

        .message {
          max-width: 650px;
          margin: 20px auto;
          padding: 15px;
          text-align: center;
          overflow-wrap: anywhere;
        }

        .center {
          text-align: center;
        }

        .my-designs button:disabled {
          opacity: .6;
          cursor: wait;
        }

        @media (max-width: 600px) {
          .my-designs h1 {
            font-size: 30px;
          }

          .account-card {
            padding: 22px;
          }

          .section-heading .primary {
            width: 100%;
          }
        }
      `}</style>
    </main>
  );
}
