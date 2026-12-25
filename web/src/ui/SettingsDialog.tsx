import { useState } from "react";
import { activeMedia, media, spotlightMedia } from "../media/MediaManager";
import { session } from "../session";
import { saveAvatar, saveLocale, saveSettings, toast, useStore } from "../store";
import type { AvatarSpec } from "../net/protocol";
import { AvatarEditor } from "./AvatarEditor";
import { askNotifyPermission } from "../notify";
import { LOCALES, localeLabel, resolveLocale, t } from "../i18n";
import { Modal } from "./Modal";

const TABS = ["profile", "media", "general"] as const;

export function SettingsDialog({ onClose, onDevices }: { onClose: () => void; onDevices: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("profile");
  const consent = useStore((x) => x.consent);
  const s = useStore((x) => x.settings);
  const meId = useStore((x) => x.meId);
  const myName = useStore((x) => x.roster.get(x.meId)?.n ?? "");
  const myAvatar = useStore((x) => x.myAvatar);
  const locale = useStore((x) => x.settings.locale);
  const [name, setName] = useState(myName);
  const [avatar, setAvatar] = useState<AvatarSpec>(useStore((x) => x.roster.get(x.meId)?.av) ?? myAvatar);
  const saveProfile = async () => {
    const r = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), avatar }) });
    if (!r.ok) return toast(t("settings.profileError"));
    saveAvatar(avatar);
    localStorage.setItem("tilework.name", name.trim());
    toast(t("settings.profileSaved"));
  };
  return (
    <Modal title={t("settings.title")} onClose={onClose}>
      <div className="chips" role="tablist" aria-label={t("settings.title")}>
        {TABS.map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} className={"chip" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{t(`settings.tab.${k}`)}</button>
        ))}
      </div>
      {tab === "profile" && meId > 0 && (
        <div className="field">
          <span>{t("join.name")}</span>
          <input maxLength={24} value={name} onChange={(e) => setName(e.target.value)} aria-label={t("join.name")} />
          <AvatarEditor value={avatar} onChange={setAvatar} />
          <button className="primary" onClick={saveProfile} disabled={!name.trim()}>{t("settings.saveProfile")}</button>
        </div>
      )}
      {tab === "media" && <>
        {consent ? <button className="btn" onClick={onDevices}>{t("media.chooseDevices")}</button> : <p className="muted">{t("media.devicesHint")}</p>}
        <label className="check">
          <input type="checkbox" checked={s.audioOnly} onChange={(e) => { saveSettings({ audioOnly: e.target.checked }); if (e.target.checked) void activeMedia().setCam(false); media.applySubscriptions(); spotlightMedia.applySubscriptions(); }} />
          <span>{t("media.audioOnly")}</span>
        </label>
        <label className="field">
          <span>{t("settings.videoLimit")}: {s.maxVideos}</span>
          <input type="range" min={1} max={12} value={s.maxVideos} onChange={(e) => { saveSettings({ maxVideos: Number(e.target.value) }); media.applySubscriptions(); }} />
        </label>
      </>}
      {tab === "general" && <>
        <label className="field">
          <span>{t("settings.language")}</span>
          <select value={resolveLocale(locale) ?? "en"} onChange={(e) => saveLocale(resolveLocale(e.target.value) ?? "en")}>
            {LOCALES.map((l) => <option key={l} value={l}>{localeLabel(l)}</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={s.sounds} onChange={(e) => saveSettings({ sounds: e.target.checked })} />
          <span>{t("settings.sounds")}</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={s.notify} onChange={async (e) => {
            const on = e.target.checked;
            if (on && !(await askNotifyPermission())) return toast(t("settings.notifyDenied"));
            saveSettings({ notify: on });
          }} />
          <span>{t("settings.notify")}</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={s.minimap} onChange={(e) => saveSettings({ minimap: e.target.checked })} />
          <span>{t("settings.minimap")}</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={s.eco} onChange={(e) => { saveSettings({ eco: e.target.checked, maxVideos: e.target.checked ? Math.min(s.maxVideos, 3) : s.maxVideos }); session.setEco(e.target.checked); media.applySubscriptions(); }} />
          <span>{t("settings.eco")}<small className="muted"> — {t("settings.ecoHint")}</small></span>
        </label>
        <label className="check">
          <input type="checkbox" checked={s.debug} onChange={(e) => saveSettings({ debug: e.target.checked })} />
          <span>{t("settings.debug")}</span>
        </label>
      </>}
      <div className="modal-actions"><button className="btn" onClick={onClose}>{t("settings.close")}</button></div>
    </Modal>
  );
}
