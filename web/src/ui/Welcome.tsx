import { useState } from "react";
import { useStore } from "../store";
import { t } from "../i18n";

const KEY = "tilework.welcomed";

/** How to move and talk, shown until closed on the first visit from this browser. */
export function Welcome() {
  const [show, setShow] = useState(() => !localStorage.getItem(KEY));
  const inCall = useStore((s) => !!s.conv);
  if (!show || inCall) return null;
  const touch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const close = () => {
    localStorage.setItem(KEY, "1");
    setShow(false);
  };
  return (
    <section className="welcome" aria-label={t("welcome.title")}>
      <b>{t("welcome.title")}</b>
      <ul>
        <li>{t(touch ? "welcome.moveTouch" : "welcome.move")}</li>
        <li>{t("welcome.talk")}</li>
        {!touch && <li>{t("welcome.help")}</li>}
      </ul>
      <button className="primary" onClick={close}>{t("welcome.close")}</button>
    </section>
  );
}
