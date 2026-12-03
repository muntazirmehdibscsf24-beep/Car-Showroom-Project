"use client";
import {useRouter} from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/client-api";
export function Account() {
const router=useRouter();
  const [register, setRegister] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(
        register ? "register" : "login",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      router.push("/dashboard");router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="success-panel">
      <h2>{register ? "Create your account" : "Welcome back."}</h2>
      <form onSubmit={submit} className="request-form">
        {register && (
          <label className="field">
            Full name
            <input name="name" required maxLength={80} />
          </label>
        )}
        <label className="field">
          Email
          <input type="email" name="email" required autoComplete="email" />
        </label>
        <label className="field">
          Password
          <input
            type="password"
            name="password"
            required
            minLength={10}
            maxLength={128}
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        <p role="alert">{error}</p>
        <button disabled={busy} className="button button-primary">
          {register ? "Register" : "Log in"}
        </button>
      </form>
      <button className="text-link" onClick={() => setRegister(!register)}>
        {register ? "Use an existing account" : "Create an account"}
      </button>
    </div>
  );
}
