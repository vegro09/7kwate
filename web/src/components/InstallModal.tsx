import React, { useEffect, useState } from "react";
import { Download } from "./Icons";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export const InstallModal: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    const dismissed = localStorage.getItem("hakawati_install_dismissed") === "1";
    if (isStandalone || dismissed) return;

    const ua = navigator.userAgent || "";
    const mobile = /Android|iPhone|iPad|iPod/i.test(ua);
    const ios = /iPhone|iPad|iPod/i.test(ua);

    if (!mobile) return;
    setIsIOS(ios);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    // Show modal on iOS or mobile browsers that don't fire beforeinstallprompt immediately
    const timer = window.setTimeout(() => {
      setVisible(true);
    }, 1200);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.clearTimeout(timer);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem("hakawati_install_dismissed", "1");
    setVisible(false);
  };

  const handleInstallAndroid = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        zIndex: 100,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "380px",
          backgroundColor: "var(--bg)",
          border: "1px solid var(--border)",
          borderRadius: "14px",
          padding: "24px",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
      >
        <div className="font-poetry" style={{ fontSize: "26px", fontWeight: 700 }}>
          حكواتي
        </div>
        <h3 style={{ fontSize: "17px", fontWeight: 600 }}>
          ثبّت «حكواتي» كتطبيق على هاتفك
        </h3>
        <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.7 }}>
          {isIOS
            ? "على آيفون: اضغط على أيقونة المشاركة (Share) أسفل المتصفح، ثم اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen)."
            : "احصل على تجربة استماع أسرع مع حفظ الكتب للعمل بدون إنترنت والوصول السريع من شاشتك الرئيسية."}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "6px" }}>
          {!isIOS && deferredPrompt && (
            <button
              onClick={handleInstallAndroid}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "11px 16px",
                borderRadius: "8px",
                backgroundColor: "var(--accent)",
                color: "var(--accent-text)",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              <Download size={16} />
              <span>تثبيت التطبيق الآن</span>
            </button>
          )}
          <button
            onClick={dismiss}
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              border: "1px solid var(--border)",
              fontSize: "14px",
              color: "var(--text-muted)",
            }}
          >
            متابعة في المتصفح
          </button>
        </div>
      </div>
    </div>
  );
};
