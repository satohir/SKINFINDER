// フォームの値の取り出しと確認（サーバー側で必ず確かめる。画面の入力制限は信用しない）
import { SKIN_ITEMS, type SkinScores } from "./constants";
import { isIsoDate, todayJst } from "./dates";

export interface FormState {
  error?: string;
  message?: string;
}

export class InputError extends Error {}

export function text(fd: FormData, name: string, max: number, label: string): string | null {
  const v = fd.get(name);
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t) return null;
  if (t.length > max) throw new InputError(`${label}は${max}文字以内で入力してください。`);
  return t;
}

/** 1〜5 の整数、空なら null（未評価） */
export function score(fd: FormData, name: string): number | null {
  const v = fd.get(name);
  if (typeof v !== "string" || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 5) throw new InputError("評価は1〜5で選んでください。");
  return n;
}

export function skinScores(fd: FormData, prefix = "skin_"): SkinScores {
  const out = {} as SkinScores;
  for (const item of SKIN_ITEMS) out[item.key] = score(fd, `${prefix}${item.key}`);
  return out;
}

export function hasAnyScore(s: Record<string, number | null>): boolean {
  return Object.values(s).some((v) => v !== null);
}

/** 日付（YYYY-MM-DD）。未来の日付は受け付けない */
export function pastDate(fd: FormData, name: string, label: string, required: boolean): string | null {
  const v = fd.get(name);
  if (typeof v !== "string" || v === "") {
    if (required) throw new InputError(`${label}を入力してください。`);
    return null;
  }
  if (!isIsoDate(v)) throw new InputError(`${label}の形式が正しくありません。`);
  if (v > todayJst()) throw new InputError(`${label}に未来の日付は入れられません。`);
  return v;
}

export function oneOf<T extends string>(fd: FormData, name: string, allowed: readonly T[]): T | null {
  const v = fd.get(name);
  if (typeof v !== "string" || v === "") return null;
  if (!(allowed as readonly string[]).includes(v)) throw new InputError("選択肢から選んでください。");
  return v as T;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v);
}

export function uuidList(fd: FormData, name: string): string[] {
  return [...new Set(fd.getAll(name).filter(isUuid))].slice(0, 50);
}

/** DB のエラーを、画面に出せる文に */
export function dbErrorMessage(message: string): string {
  if (/ログインが必要/.test(message) || /JWT|401|42501/.test(message)) {
    return "ログインの有効期限が切れました。もう一度ログインしてください。";
  }
  // DB の関数が出す日本語のメッセージ（入力の誤り）はそのまま見せる
  if (/^[^a-zA-Z]*[ぁ-んァ-ン一-龥]/.test(message) && !/violates|constraint/.test(message)) return `${message}。`;
  return `保存できませんでした。時間をおいてもう一度お試しください。（${message}）`;
}
