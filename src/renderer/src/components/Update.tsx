// Atualização sempre com permissão: o app avisa, a pessoa decide baixar e decide quando instalar.
import { useEffect, useState } from "react";
import type { UpdateState } from "../../../shared/types";
import { api } from "../core/store";
import { useT } from "../i18n";
import { useTheme } from "../theme/ThemeProvider";

const RELEASES = "https://github.com/ThomskLZ/FiqueDeBoa/releases/latest";
const SKIP_KEY = "fdb.update.skip";

export function useUpdate(): [UpdateState | null, (u: UpdateState) => void] {
  const [upd, setUpd] = useState<UpdateState | null>(null);
  useEffect(() => {
    void api.getUpdate().then(setUpd);
    return api.onUpdate(setUpd);
  }, []);
  return [upd, setUpd];
}

/** Botões de acordo com o estado: Procurar → Baixar → Reiniciar / Instalar ao fechar. */
export function UpdateActions({
  upd,
  onChange,
}: {
  upd: UpdateState | null;
  onChange: (u: UpdateState) => void;
}) {
  const { ui } = useTheme();
  const t = useT();
  if (upd?.status === "available")
    return (
      <div className="fdb-upd-actions">
        <ui.Button
          size="sm"
          variant="ghost"
          icon="link"
          onClick={() => api.openExternal(RELEASES)}
        >
          {t("upd.notes")}
        </ui.Button>
        <ui.Button size="sm" variant="primary" onClick={api.downloadUpdate}>
          {t("upd.download", { v: upd.version ?? "" })}
        </ui.Button>
      </div>
    );
  if (upd?.status === "downloading")
    return <ui.Progress value={(upd.progress ?? 0) / 100} />;
  if (upd?.status === "ready")
    return (
      <div className="fdb-upd-actions">
        {!upd.installOnQuit && (
          <ui.Button
            size="sm"
            variant="ghost"
            onClick={api.installUpdateOnQuit}
          >
            {t("upd.onQuit")}
          </ui.Button>
        )}
        <ui.Button size="sm" variant="primary" onClick={api.installUpdate}>
          {t("upd.install")}
        </ui.Button>
      </div>
    );
  return (
    <ui.Button
      size="sm"
      icon="relogio"
      onClick={() => void api.checkUpdate().then(onChange)}
    >
      {t("upd.check")}
    </ui.Button>
  );
}

/** Faixa no topo do app quando tem versão nova. "Agora não" esconde até sair outra versão. */
export function UpdateBanner() {
  const { ui } = useTheme();
  const t = useT();
  const [upd, setUpd] = useUpdate();
  const [skipped, setSkipped] = useState(() => localStorage.getItem(SKIP_KEY));
  if (!upd || !["available", "downloading", "ready"].includes(upd.status))
    return null;
  if (upd.status === "available" && skipped === upd.version) return null;
  if (upd.status === "ready" && upd.installOnQuit) return null;
  const v = upd.version ?? "";
  const title =
    upd.status === "available"
      ? t("upd.bannerAvailable", { v })
      : upd.status === "downloading"
        ? t("upd.bannerDownloading", { v, p: upd.progress ?? 0 })
        : t("upd.bannerReady", { v });
  const sub =
    upd.status === "available"
      ? t("upd.bannerAvailableSub")
      : upd.status === "ready"
        ? t("upd.bannerReadySub")
        : "";
  return (
    <ui.Panel className="fdb-upd-banner" tone="cool">
      <div className="fdb-upd-row">
        <ui.Icon name="aviso" size={20} />
        <div className="fdb-upd-text">
          <b>{title}</b>
          {sub && <span>{sub}</span>}
        </div>
        <UpdateActions upd={upd} onChange={setUpd} />
        {upd.status === "available" && (
          <ui.Button
            size="sm"
            variant="ghost"
            onClick={() => {
              localStorage.setItem(SKIP_KEY, v);
              setSkipped(v);
            }}
          >
            {t("upd.later")}
          </ui.Button>
        )}
      </div>
    </ui.Panel>
  );
}
