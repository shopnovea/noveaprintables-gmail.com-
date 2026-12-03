
"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

type Health = {
  connected: boolean;
  store: string;
  shopId: string;
  storeAccess: boolean;
  orderReadAccess: boolean;
  artworkReadAccess: boolean;
  ordering: string;
  fulfillment: string;
};

export default function AdminPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function checkConnection() {
    setLoading(true);
    setError("");
    setHealth(null);

    try {
      const { data } = await supabase.auth.getSession();

      if (!data.session) {
        throw new Error("Please sign in to your owner account.");
      }

      const response = await fetch("/api/keepsake-health", {
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Connection failed.");
      }

      setHealth(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Connection failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#FCF5EB",
      padding: "40px 20px",
      color: "#493B43",
      fontFamily: "Arial, sans-serif"
    }}>
      <div style={{ maxWidth: 850, margin: "auto" }}>
        <a href="/">← Back to Shop</a>

        <h1>NOVÉA Management</h1>
        <p>Private owner dashboard</p>

        <section style={{
          background: "#FFFFFF",
          padding: 25,
          borderRadius: 16,
          marginTop: 25,
          border: "1px solid #DDD5CC"
        }}>
          <h2>Printify Connection</h2>

          <button
            onClick={checkConnection}
            disabled={loading}
            style={{
              background: "#BFD3E3",
              border: "none",
              borderRadius: 10,
              padding: "14px 22px",
              cursor: "pointer",
              fontWeight: "bold"
            }}
          >
            {loading ? "Checking..." : "Check Connection"}
          </button>

          {error && (
            <p style={{ color: "#A33" }}>{error}</p>
          )}

          {health && (
            <div style={{
              marginTop: 20,
              lineHeight: 1.9
            }}>
              <h3 style={{ color: "#426747" }}>
                ✓ Printify Connected
              </h3>

              <div>Store: {health.store}</div>
              <div>Store ID: {health.shopId}</div>
              <div>Store access: {health.storeAccess ? "✓" : "Failed"}</div>
              <div>Order access: {health.orderReadAccess ? "✓" : "Failed"}</div>
              <div>Artwork access: {health.artworkReadAccess ? "✓" : "Failed"}</div>
              <hr />
              <div>Ordering: {health.ordering}</div>
              <div>Fulfillment: {health.fulfillment}</div>
              <p>Read-only connection check.</p>
            </div>
          )}
        </section>

        <section style={{
          background: "#E0E6D9",
          padding: 25,
          borderRadius: 16,
          marginTop: 20
        }}>
          <h2>Order Management</h2>
          <p>Coming soon</p>
          <p>
            Review paid orders, approve fulfillment
            and monitor production and shipping.
          </p>
        </section>
      </div>
    </main>
  );
}
