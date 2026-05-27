"use client";

function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body className="p-8 text-center">
        <h1>Something went wrong.</h1>
        <p>Please try again or return to the home page.</p>
        <button type="button" onClick={() => reset()}>Try Again</button>
      </body>
    </html>
  );
}

export default GlobalError;
