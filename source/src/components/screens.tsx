"use client";
import { useState } from "react";
import { parseSave, type Legacy } from "@/game/save";

import { Btn, Icon } from "./ui";

export function download(name: string, text: string, report?: (message: string, ok: boolean) => void) {
  // the Android WebView cannot save blob downloads; copy the text instead
  if (location.hostname === "appassets.androidplatform.net") {
    if (!navigator.clipboard) return report?.("روی این دستگاه نمی‌شه کپی کرد", false);
    navigator.clipboard.writeText(text).then(
      () => report?.("متن کپی شد. یه جای امن نگهش دار.", true),
      () => report?.("کپی نشد", false),
    );
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** shown when neither the save nor any backup can be read: nothing is deleted without the player's say */
export function RecoveryScreen({
  raw,
  restore,
  startNew,
}: {
  raw: string;
  restore: (text: string) => void;
  startNew: () => void;
}) {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [bad, setBad] = useState(false);
  return (
    <div className="shell recovery">
      <div className="overlay fallback">
        <div className="modal">
          <h3 className="modal-title">ذخیره خوانده نشد</h3>
          <p className="text-sm leading-7">
            ذخیرهٔ بازی و پشتیبان‌هات خراب شدن. <b>چیزی پاک نشده.</b> یه نسخه از فایل خراب رو هم برات نگه داشتیم.
          </p>
          <Btn tone="blue" onClick={() => download("soltan-shahr-broken-save.json", raw, setMessage)}>
            دانلود ذخیره‌ی خراب
          </Btn>
          {message && (
            <p role="status" className="hint">
              {message}
            </p>
          )}
          <textarea
            dir="ltr"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setBad(false);
            }}
            placeholder="متن پشتیبان رو اینجا بذار"
            className="h-24 select-text rounded-xl border border-slate-300 bg-white p-2 text-xs"
          />
          {bad && <p className="text-xs text-rose-600">این متن ذخیره‌ی معتبری نیست.</p>}
          <Btn disabled={!text.trim()} onClick={() => (parseSave(text) ? restore(text) : setBad(true))}>
            بازیابی از متن
          </Btn>
          <Btn tone="gray" onClick={startNew}>
            شروع بازی تازه
          </Btn>
        </div>
      </div>
    </div>
  );
}

export function LegacyNotice({ legacy, accept, skip }: { legacy: Legacy; accept: () => void; skip: () => void }) {
  const [message, setMessage] = useState("");
  return (
    <div className="overlay fallback">
      <div className="modal anim-pop">
        <h3 className="modal-title">
          <Icon n="bell" c="inline ml-1" />
          ذخیره‌ی نسخه‌ی قدیمی
        </h3>
        <p className="text-sm leading-7">
          ذخیرهٔ بازی قدیمیت رو پیدا کردیم. قانونای بازی عوض شده و{" "}
          <b>نمی‌تونیم پول، شغل و دارایی‌های قبلیتو بیاریم اینجا.</b> ذخیرهٔ قبلیت سر جاش می‌مونه. با کاوه و ۳۰
          میلیون سرمایه شروع می‌کنی.
        </p>
        <Btn tone="gold" onClick={accept}>
          دریافت هدیه و شروع
        </Btn>
        <Btn tone="blue" onClick={() => download("soltan-shahr-old-save.json", legacy.raw, setMessage)}>
          دانلود داده‌ی قدیمی
        </Btn>
        {message && (
          <p role="status" className="hint">
            {message}
          </p>
        )}
        <Btn tone="gray" onClick={skip}>
          شروع عادی
        </Btn>
      </div>
    </div>
  );
}
