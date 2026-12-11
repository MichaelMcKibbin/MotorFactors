export default function LoginPage() {
  return (
    <section className="content-width page-section narrow-section">
      <p className="eyebrow">Account access</p>
      <h1>Sign in</h1>
      <p className="section-intro">
        Sign-in functionality is not yet implemented.
      </p>
      <form className="form-card">
        <fieldset className="form-fields" disabled>
          <legend>Sign-in form</legend>
          <label htmlFor="email">Email address</label>
          <input
            autoComplete="email"
            id="email"
            name="email"
            placeholder="name@example.com"
            type="email"
          />
          <label htmlFor="password">Password</label>
          <input
            autoComplete="current-password"
            id="password"
            name="password"
            type="password"
          />
          <button className="button button-primary" type="submit">
            Sign in
          </button>
        </fieldset>
        <p aria-live="polite" className="notice" role="status">
          Authentication and form submission are not available in this initial
          framework.
        </p>
      </form>
    </section>
  );
}
