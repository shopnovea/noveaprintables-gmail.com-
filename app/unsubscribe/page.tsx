import { validateUnsubscribeToken } from "../../lib/order-email-preferences";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Email Preferences | NOVÉA ODELIS",
  robots: { index: false, follow: false }
};

type Params = {
  searchParams: Promise<{
    userId?: string;
    signature?: string;
    status?: string;
  }>;
};

export default async function UnsubscribePage({ searchParams }: Params) {
  const params = await searchParams;
  const done = params.status === "success";
  const userId = params.userId ?? "";
  const signature = params.signature ?? "";
  const valid = validateUnsubscribeToken(userId, signature);
  const action = "/api/unsubscribe?" + new URLSearchParams({ userId, signature });

  return (
    <main style={{
      minHeight: "100vh",
      padding: "60px 20px",
      background: "#FCF5EB",
      color: "#493B43",
      fontFamily: "Arial, sans-serif"
    }}>
      <section style={{
        margin: "0 auto",
        maxWidth: 540,
        background: "#FFFFFF",
        borderRadius: 16,
        padding: 32,
        boxShadow: "0 3px 20px #493B4312"
      }}>
        <h1>NOVÉA ODELIS Email Preferences</h1>
        {done ? (
          <>
            <h2>You&apos;re unsubscribed</h2>
            <p>We&apos;ve saved your preference. You won&apos;t receive future optional
              NOVÉA order-update emails.</p>
            <p>Essential payment, security, and shipment information can still
              be delivered when necessary. You can also see orders in your account.</p>
          </>
        ) : !valid ? (
          <>
            <p>This unsubscribe link is invalid or unavailable.</p>
            <p>To update your email preferences, use a valid link from a recent
              NOVÉA email.</p>
          </>
        ) : (
          <>
            <h2>Unsubscribe from optional order emails?</h2>
            <p>You can stop future optional order confirmations and updates from NOVÉA.
              Essential payment, security, and shipment communications may still be sent.</p>
            <form method="post" action={action}>
              <button type="submit" name="intent" value="unsubscribe" style={{
                background: "#BFD3E3", border: "none",
                borderRadius: 10, padding: "13px 22px",
                fontSize: 16, cursor: "pointer", color: "#322C33"
              }}>
                Unsubscribe
              </button>
            </form>
          </>
        )}
        <p style={{marginTop: 24}}>
          <a href="/my-orders" style={{color: "#493B43"}}>
            View My Orders
          </a>
        </p>
      </section>
    </main>
  );
}
