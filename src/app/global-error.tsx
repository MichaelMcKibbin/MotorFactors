"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-IE">
      <body>
        <main style={{ maxWidth: "40rem", margin: "4rem auto", padding: "1rem", fontFamily: "sans-serif" }}>
          <h1>Service temporarily unavailable</h1>
          <p>We cannot verify your session or complete your request right now. Please try again later.</p>
          <button type="button" onClick={reset}>Try again</button>
        </main>
      </body>
    </html>
  );
}
