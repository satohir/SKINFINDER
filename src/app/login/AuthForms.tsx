"use client";

import { useState } from "react";
import { ActionForm, FormMessage, SubmitButton } from "@/components/skinlog/ActionForm";
import { Field, inputClass } from "@/components/skinlog/ui";
import { signIn, signUp } from "./actions";

export function AuthForms({ next, initialMode }: { next: string; initialMode: "signin" | "signup" }) {
  const [mode, setMode] = useState(initialMode);
  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="ログインか新規登録か" className="flex border-b border-line">
        {(
          [
            ["signin", "ログイン"],
            ["signup", "新規登録"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`-mb-px min-h-12 cursor-pointer border-b-2 px-5 text-[15px] ${
              mode === m ? "border-terracotta-deep font-bold text-ink" : "border-transparent text-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "signin" ? (
        <ActionForm key="signin" action={signIn} className="flex flex-col gap-5" aria-label="ログイン">
          <input type="hidden" name="next" value={next} />
          <Field label="メールアドレス" htmlFor="email">
            <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
          </Field>
          <Field label="パスワード" htmlFor="password">
            <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
          </Field>
          <FormMessage />
          <div>
            <SubmitButton pendingLabel="ログインしています…">ログイン</SubmitButton>
          </div>
        </ActionForm>
      ) : (
        <ActionForm key="signup" action={signUp} className="flex flex-col gap-5" aria-label="新規登録">
          <Field label="メールアドレス" htmlFor="su-email">
            <input id="su-email" name="email" type="email" autoComplete="email" required className={inputClass} />
          </Field>
          <Field label="パスワード" htmlFor="su-password" hint="8文字以上">
            <input
              id="su-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              className={inputClass}
            />
          </Field>
          <Field label="パスワード（確認）" htmlFor="su-password2">
            <input
              id="su-password2"
              name="password_confirm"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              className={inputClass}
            />
          </Field>
          <p className="text-[13px] text-muted">登録のあとに、肌の記録の扱いについての同意をお願いします。</p>
          <FormMessage />
          <div>
            <SubmitButton pendingLabel="登録しています…">登録する</SubmitButton>
          </div>
        </ActionForm>
      )}
    </div>
  );
}
