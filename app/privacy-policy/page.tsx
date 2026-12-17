
export default function PrivacyPolicy() {
  return (
    <main style={{ minHeight: '100vh', backgroundColor: '#FFFFFF', padding: '40px 20px', color: '#492D35', fontFamily: 'Arial, sans-serif', fontSize: '1.125rem', lineHeight: 1.7, overflowWrap: 'anywhere' }}>
      <article style={{ maxWidth: '800px', margin: '0 auto' }}>
        <a href="/" style={{ color: '#652C46', display: 'inline-block', padding: '12px 0' }}> BACK TO SHOP</a>
        <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 'normal', fontSize: 'clamp(2rem, 5vw, 3rem)', textAlign: 'center', color: '#652C46' }}>Privacy Policy</h1>
        <p>Last updated: November 29, 2026</p>
        <p>At NOVÉA ODELIS PRINTABLES, we respect your privacy. This policy explains how information is handled when you browse our website at noveaodelis.com, purchase digital printables or contact us.</p>

        <h2 style={heading}>Information We Collect</h2>
        <p>When you make a purchase, Stripe collects checkout information, which may include your email address, payment information and billing details. We may receive your email address, order details and payment confirmation. If you contact us, we receive the information you choose to provide. Our hosting and storage providers may also process technical information such as IP addresses and request logs.</p>

        <h2 style={heading}>How Information Is Used</h2>
        <p>Information is used to process purchases, verify payments, deliver digital files, respond to questions, understand website usage, improve our products and services, maintain website security and meet applicable legal obligations.</p>

        <h2 style={heading}>Website Analytics</h2>
        <p>We use Vercel Web Analytics to understand how visitors use our website and improve their shopping experience. Analytics may include page views, visitor counts, general geographic location, referring websites, browser types and device types.</p>
        <p>We may also count anonymous Creative Studio actions, such as starting coloring, creating a design, downloading artwork, saving a design or choosing to use artwork on a product. These event counts do not send the artwork itself, filenames, design titles, account identifiers or email addresses.</p>
        <p>Vercel Web Analytics is designed to measure website usage without relying on traditional tracking cookies. Technical information may be processed to produce visitor statistics. Our analytics setup does not intentionally collect your name, email address or payment details.</p>
        <p>We configure our analytics to exclude sensitive purchase confirmation pages and remove URL query parameters from analytics events as a privacy precaution. Analytics information helps us understand which areas of our website are popular and improve our printable collections.</p>
        <p>You may use your browser's privacy settings or content-blocking tools to limit analytics collection. For more information, please review the <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" style={{ color: '#652C46' }}>Vercel Privacy Policy</a>.</p>

        <h2 style={heading}>Payments and Service Providers</h2>
        <p>Payments are processed by Stripe. Our website uses Vercel for hosting and website analytics, and Supabase for digital file storage. These providers process information as needed to provide their services. Please see their respective privacy policies for more information.</p>
        <p>We do not directly collect full payment card numbers through our shop. Please do not send payment card information by email.</p>

        <h2 style={heading}>Google Customer Reviews</h2>
        <p>After checkout, you may be offered an optional survey from Google Customer Reviews. If you choose to take part, we share your order number, email address, country and estimated delivery date with Google so that Google can email you a short survey about your purchase. Google may use cookies or similar technologies on our order confirmation pages to provide this service, and handles this information under the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" style={{ color: '#652C46' }}>Google Privacy Policy</a>. Taking part is optional. You can manage or block cookies in your browser settings.</p>

        <h2 style={heading}>Browser Storage and Downloads</h2>
        <p>Our shop uses browser session storage to remember your selected coloring pages and activities and manage your basket. Purchase confirmation links provide access to purchased files. Please keep these links private and save your downloads to your device.</p>

        <h2 style={heading}>Email Communications</h2>
        <p>Purchasing a product does not automatically subscribe you to marketing emails. If we introduce an optional newsletter, you will be able to unsubscribe from marketing messages.</p>

        <h2 style={heading}>Information Retention and Your Choices</h2>
        <p>Purchase and support information may be retained as needed to provide services, resolve disputes, maintain business records and comply with legal obligations. Depending on applicable law, you may have rights to access, correct or request deletion of personal information. Contact us to make a request.</p>

        <h2 style={heading}>Children&apos;s Privacy</h2>
        <p>Our digital printables are suitable for a range of ages, but purchases should be made by adults. Our checkout is not intended to collect personal information directly from children. Please contact us if you believe a child has provided personal information to us.</p>

        <h2 style={heading}>Changes to This Policy</h2>
        <p>We may update this policy as our shop and services change. The latest version will be available on our website.</p>

        <section aria-labelledby="questions-heading" style={{ backgroundColor: '#D6B894', borderRadius: '16px', padding: '20px', margin: '32px auto', textAlign: 'center' }}>
          <h2 id="questions-heading" style={{ ...heading, marginTop: 0 }}>QUESTIONS</h2>
          <a href="mailto:noveaprintables@gmail.com" style={{ color: '#652C46', textDecoration: 'underline' }}>noveaprintables@gmail.com</a>
        </section>

        <footer style={{ textAlign: 'center', fontFamily: 'Georgia, serif', color: '#492D35', marginTop: '32px' }}>Made with love &amp; a little creativity. ♡</footer>
      </article>
    </main>
  );
}

const heading = { fontFamily: 'Georgia, serif', fontWeight: 'normal', fontSize: '1.5rem', color: '#652C46', marginTop: '28px' } as const;
