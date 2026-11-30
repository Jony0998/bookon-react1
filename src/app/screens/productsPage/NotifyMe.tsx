import React, { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import ProductService from "../../services/ProductService";
import { useGlobals } from "../../hooks/useGlobals";
import { apiErrorText } from "../../../lib/apiError";
import { CheckIcon, MailIcon } from "../../components/ui/Icons";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Sold-out book: "Tell me when it's back". A signed-in reader with an email
 * needs one click; guests (and accounts without an email) type an address.
 */
export default function NotifyMe({ productId }: { productId: string }) {
  const { t, i18n } = useTranslation();
  const { authMember } = useGlobals();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const needEmail = !authMember?.memberEmail;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (needEmail && !EMAIL_RE.test(email.trim())) {
      setError(t("errors.invalidEmail"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await new ProductService().notifyMe(productId, i18n.language, needEmail ? email.trim() : undefined);
      setDone(result.email);
    } catch (err) {
      setError(apiErrorText(err, t));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <p className="bo-notify bo-notify--done" role="status">
        <CheckIcon size={18} /> {t("notify.done", { email: done })}
      </p>
    );
  }

  return (
    <form className="bo-notify" onSubmit={submit} noValidate>
      <p className="bo-notify__text"><MailIcon size={18} /> {t("notify.text")}</p>
      <div className="bo-notify__row">
        {needEmail ? (
          <>
            <label htmlFor="notify-email" className="bo-sr-only">{t("reception.email")}</label>
            <input id="notify-email" className="bo-input" type="email" autoComplete="email" placeholder={t("notify.placeholder")} value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} aria-invalid={!!error} />
          </>
        ) : null}
        <button type="submit" className="bo-btn bo-btn--dark" disabled={busy}>{t("notify.button")}</button>
      </div>
      {error ? <small className="bo-field__error" role="alert">{error}</small> : null}
    </form>
  );
}
