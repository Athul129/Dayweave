import { FormEvent, useState } from "react";
import { ArrowUpRight, Check, Eye, EyeOff, Leaf, LoaderCircle, LockKeyhole } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function ResetPasswordScreen() {
  const { recoveryMode, recoveryError, updatePassword, clearRecoveryState, signOut } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const returnToLogin = async () => {
    clearRecoveryState();
    await signOut();
    window.location.href = "/";
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!recoveryMode) return;
    if (password.length < 6) return setError("Use a password with at least six characters.");
    if (password !== confirmPassword) return setError("Passwords do not match.");
    setSubmitting(true);
    try {
      const response = await updatePassword(password);
      if (response.error) setError(response.error.message.includes("at least") ? "Use a password with at least six characters." : "This password reset link is no longer valid. Request a new one and try again.");
      else setSuccess(true);
    } catch {
      setError("This password reset link is no longer valid. Request a new one and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return <main className="auth-shell"><section className="auth-card" aria-labelledby="reset-title">
    <div className="auth-brand"><div className="auth-brand-mark"><img src="/images/dayweave-mark.webp" alt="" /></div><strong>dayweave</strong></div>
    <div className="auth-intro"><span className="eyebrow accent"><Leaf size={13} /> YOUR WAY BACK</span><h1 id="reset-title">Choose a new<br />password.</h1><p>Set a fresh password and return to your quiet workspace.</p></div>
    {success ? <div className="auth-confirmation" role="status" aria-live="polite"><div className="auth-confirmation-mark"><Check size={19} /></div><h2>Password updated.</h2><p>Your password is ready. You can now sign in with the new one.</p><button type="button" className="secondary-action auth-wide-action" onClick={returnToLogin}>Back to sign in</button></div>
      : recoveryError || !recoveryMode ? <div className="auth-confirmation" role="alert"><h2>Reset link unavailable.</h2><p>{recoveryError || "Open the password reset link from your email to choose a new password."}</p><button type="button" className="secondary-action auth-wide-action" onClick={returnToLogin}>Back to sign in</button></div>
      : <form className="auth-form" onSubmit={submit} noValidate>
        <label className="auth-field"><span>New password</span><div className="auth-input-wrap"><LockKeyhole size={16} /><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={6} required placeholder="At least 6 characters" /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
        <label className="auth-field"><span>Confirm password</span><div className="auth-input-wrap"><LockKeyhole size={16} /><input type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={6} required placeholder="Enter your password again" /><button type="button" className="auth-password-toggle" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}>{showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="primary-action auth-submit" type="submit" disabled={submitting}>{submitting ? <LoaderCircle size={16} className="auth-spinner" /> : <ArrowUpRight size={16} />} {submitting ? "Updating password..." : "Update password"}</button>
      </form>}
  </section><aside className="auth-aside"><span className="eyebrow">A LITTLE DIRECTION</span><blockquote>Make space for<br />what comes next.</blockquote><p>Dayweave keeps the day spacious, so your attention can land somewhere real.</p></aside></main>;
}
