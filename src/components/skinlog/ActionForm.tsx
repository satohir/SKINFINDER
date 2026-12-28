"use client";

import { createContext, useActionState, useContext, useTransition, type ReactNode } from "react";
import type { FormState } from "@/lib/skinlog/form";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

const Ctx = createContext<{ pending: boolean; state: FormState }>({ pending: false, state: {} });

/**
 * サーバーアクションに送るフォーム。
 * 入力エラーで戻ってきたときに、書いた内容が消えないようにしている
 * （form の action 属性に渡すと、React が送信後に入力を空に戻すため）。
 */
export function ActionForm({
  action,
  children,
  className,
  "aria-label": ariaLabel,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  const [state, formAction, actionPending] = useActionState(action, {});
  const [transitionPending, startTransition] = useTransition();
  const pending = actionPending || transitionPending;
  return (
    <Ctx value={{ pending, state }}>
      <form
        aria-label={ariaLabel}
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => formAction(fd));
        }}
      >
        {children}
      </form>
    </Ctx>
  );
}

/** 送信中は押せないボタン */
export function SubmitButton({
  children,
  pendingLabel = "保存しています…",
  variant = "primary",
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "danger" | "outline";
}) {
  const { pending } = useContext(Ctx);
  const cls =
    variant === "danger"
      ? "bg-terracotta-deep text-white hover:bg-terracotta-dark"
      : variant === "outline"
        ? "border border-forest bg-surface text-forest hover:bg-forest-soft"
        : "bg-forest text-white hover:bg-[#2b4535]";
  return (
    <button
      type="submit"
      disabled={pending}
      className={`min-h-12 cursor-pointer rounded-md px-8 py-3 font-bold disabled:cursor-wait disabled:opacity-70 ${cls}`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** アクションから返ってきたエラー・お知らせ */
export function FormMessage() {
  const { state } = useContext(Ctx);
  if (state.error) {
    return (
      <p role="alert" className="rounded-md border border-terracotta-deep bg-[#fbeee7] px-4 py-3 text-[15px] text-terracotta-dark">
        {state.error}
      </p>
    );
  }
  if (state.message) {
    return (
      <p role="status" className="rounded-md border border-forest bg-forest-soft px-4 py-3 text-[15px] text-forest">
        {state.message}
      </p>
    );
  }
  return null;
}
