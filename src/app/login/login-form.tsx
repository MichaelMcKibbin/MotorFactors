"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { signInAction, type LoginState } from "@/app/actions/auth";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className="button button-primary" disabled={pending} type="submit">
      {pending ? "Signing in..." : "Sign in"}
    </button>
  );
}

export default function LoginForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(
    signInAction,
    {},
  );

  return (
    <form action={formAction} className="form-card">
      <fieldset className="form-fields">
        <legend>Sign-in form</legend>
        <label htmlFor="email">Email address</label>
        <input
          aria-describedby={state.emailError ? "email-error" : undefined}
          autoComplete="email"
          id="email"
          name="email"
          placeholder="name@example.com"
          required
          type="email"
        />
        {state.emailError && (
          <p className="field-error" id="email-error">
            {state.emailError}
          </p>
        )}
        <label htmlFor="password">Password</label>
        <input
          aria-describedby={state.passwordError ? "password-error" : undefined}
          autoComplete="current-password"
          id="password"
          name="password"
          required
          type="password"
        />
        {state.passwordError && (
          <p className="field-error" id="password-error">
            {state.passwordError}
          </p>
        )}
        <SubmitButton />
      </fieldset>
      {state.message && (
        <p aria-live="polite" className="notice" role="alert">
          {state.message}
        </p>
      )}
    </form>
  );
}
