import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { serverApi } from "../../../lib/config";
import { CheckIcon, SendIcon } from "../../components/ui/Icons";

type Status = { enabled: boolean; linked: boolean };
const WATCH_MS = 3000;
const WATCH_FOR_MS = 3 * 60 * 1000;

/**
 * "Get order updates and replies in Telegram". Linking: the site asks for a
 * one-time t.me link, the reader presses Start in the bot, and this card
 * notices the link by itself (checks every 3 s for a few minutes).
 */
export default function TelegramCard() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<Status | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const watchUntil = useRef(0);

  const load = useCallback(
    () =>
      axios
        .get<Status>(`${serverApi}/member/telegram`, { withCredentials: true })
        .then((r) => setStatus(r.data))
        .catch(() => setStatus({ enabled: false, linked: false })),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  // after "Connect", wait for the reader to press Start in the bot
  useEffect(() => {
    if (!link || status?.linked) return;
    const timer = window.setInterval(() => {
      if (Date.now() > watchUntil.current) return window.clearInterval(timer);
      load();
    }, WATCH_MS);
    return () => window.clearInterval(timer);
  }, [link, status?.linked, load]);

  if (!status?.enabled) return null;

  const connect = async () => {
    setBusy(true);
    setError(false);
    try {
      const { data } = await axios.post<{ url: string }>(`${serverApi}/member/telegram/link`, {}, { withCredentials: true });
      setLink(data.url);
      watchUntil.current = Date.now() + WATCH_FOR_MS;
      window.open(data.url, "_blank", "noopener"); // the link stays visible if a popup blocker says no
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      await axios.delete(`${serverApi}/member/telegram`, { withCredentials: true });
      setLink(null);
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bo-card bo-me__section bo-tg" aria-labelledby="tg-title">
      <div className="bo-me__section-head">
        <span className="bo-me__section-title" id="tg-title"><SendIcon size={20} />{t("telegram.title")}</span>
        {status.linked ? <span className="bo-tg__on"><CheckIcon size={16} /> {t("telegram.linked")}</span> : null}
      </div>
      <p className="bo-muted bo-tg__text">{status.linked ? t("telegram.linkedText") : t("telegram.text")}</p>
      {status.linked ? (
        <button type="button" className="bo-btn bo-btn--ghost" onClick={disconnect} disabled={busy}>{t("telegram.disconnect")}</button>
      ) : link ? (
        <div className="bo-tg__wait" role="status">
          <span className="bo-tg__dot" aria-hidden="true" />
          <span>{t("telegram.waiting")}</span>
          <a className="bo-btn bo-btn--primary" href={link} target="_blank" rel="noopener noreferrer">{t("telegram.open")}</a>
        </div>
      ) : (
        <button type="button" className="bo-btn bo-btn--primary" onClick={connect} disabled={busy}>
          <SendIcon size={18} /> {t("telegram.connect")}
        </button>
      )}
      {error ? <p className="bo-alert" role="alert">{t("errors.generic")}</p> : null}
    </section>
  );
}
