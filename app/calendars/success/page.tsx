"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import GoogleReviewsOptIn from "../../GoogleReviewsOptIn";

type Calendar = {
  id: string;
  name: string;
};

function CalendarSuccess() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  const [calendars, setCalendars] = useState<Calendar[]>([]);
  const [amountPaid, setAmountPaid] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function verifyPurchase() {
      if (!sessionId) {
        setError("No checkout session was found.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `/api/calendar-download?session_id=${encodeURIComponent(sessionId)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to verify your purchase."
          );
        }

        setCalendars(data.calendars);
        setAmountPaid(data.amount_paid);

        try {
          const clearedKey = `novea-calendar-completed-${sessionId}`;

          if (!sessionStorage.getItem(clearedKey)) {
            sessionStorage.removeItem(
              "novea-calendar-selection-2027"
            );
            sessionStorage.setItem(clearedKey, "1");
          }
        } catch {
          // Downloads remain available if browser storage is disabled.
        }

      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to verify your purchase."
        );
      } finally {
        setLoading(false);
      }
    }

    verifyPurchase();
  }, [sessionId]);

  return (
    <>
    {sessionId && <GoogleReviewsOptIn sessionId={sessionId} />}
    <main
      style={{
        minHeight: "100vh",
        background: "#FFFFFF",
        color: "#492D35",
        padding: "60px 20px",
        textAlign: "center",
      }}
    >
      <meta name="robots" content="noindex, nofollow" />
      <meta name="referrer" content="no-referrer" />

      <div
        style={{
          maxWidth: "720px",
          margin: "0 auto",
          background: "#FFFFFF",
          borderRadius: "24px",
          padding: "40px 24px",
          boxShadow: "0 8px 30px rgba(101,44,70,0.08)",
        }}
      >
        <p
          style={{
            color: "#652C46",
            letterSpacing: "3px",
            fontSize: "14px",
          }}
        >
          NOVÉA ODELIS PRINTABLES
        </p>

        {loading ? (
          <h2>Verifying your purchase...</h2>
        ) : error ? (
          <>
            <h1>Purchase Verification</h1>
            <p>{error}</p>
            <p>
              If you have completed your payment, please
              refresh this page or contact us for help.
            </p>
          </>
        ) : (
          <>
            <div style={{ fontSize: "48px" }}>♡</div>

            <h1
              style={{
                color: "#652C46",
                fontSize: "36px",
                marginBottom: "12px",
              }}
            >
              Thank You for Your Purchase!
            </h1>

            <p>Your 2027 calendars are ready to download.</p>

            <p style={{ fontWeight: "bold" }}>
              Total Paid: ${(amountPaid / 100).toFixed(2)}
            </p>

            <div
              style={{
                display: "grid",
                gap: "18px",
                margin: "30px 0",
              }}
            >
              {calendars.map(calendar => (
                <div
                  key={calendar.id}
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EADBC8",
                    borderRadius: "16px",
                    padding: "24px",
                  }}
                >
                  <h2
                    style={{
                      color: "#652C46",
                      fontSize: "22px",
                    }}
                  >
                    2027 {calendar.name} Calendar
                  </h2>

                  <p>January – December · 12-page PDF</p>

                  <a
                    href={`/api/calendar-download?session_id=${encodeURIComponent(
                      sessionId || ""
                    )}&calendar=${encodeURIComponent(calendar.id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-block",
                      background: "#652C46",
                      color: "#FFFFFF",
                      padding: "14px 26px",
                      borderRadius: "10px",
                      textDecoration: "none",
                      fontWeight: "bold",
                    }}
                  >
                    Download Calendar PDF
                  </a>
                </div>
              ))}
            </div>

            <p>
              Please save your downloaded PDFs to your device.
              You can print them whenever you need them for
              personal use.
            </p>

            <p style={{ fontStyle: "italic" }}>
              Inspired by Life. Created with Love.
            </p>
          </>
        )}

        <p style={{ marginTop: "30px", fontSize: "14px" }}>
          Need help?{" "}
          <a
            href="mailto:noveaprintables@gmail.com"
            style={{ color: "#652C46" }}
          >
            noveaprintables@gmail.com
          </a>
        </p>

        <a
          href="/calendars"
          style={{
            display: "inline-block",
            marginTop: "20px",
            color: "#652C46",
            textDecoration: "underline",
          }}
        >
          Back to Calendars
        </a>
      </div>
    </main>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p>Loading your purchase...</p>}>
      <CalendarSuccess />
    </Suspense>
  );
}
