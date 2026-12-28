// .env.local が Next.js に読み込める状態かを確かめる（npm run dev の前に自動で動く）。
//
//   npm run env:check
//
// Windows でよくある「書いたのに読み込まれない」原因を見つけて、直し方を表示します。
// ・ファイル名が .env.local.txt になっている（メモ帳の保存）
// ・文字コードが UTF-16（PowerShell 5 の `>` や Out-File の既定）… Next.js は1行も読めない
// ・キーの名前の違い、値が空、秘密のキーを貼ってしまった など
//
// UTF-16 のときだけは、元のファイルを .env.local.utf16.bak に残して UTF-8 に変換し直します
// （中身は変えず、文字コードだけ変えます）。それ以外はファイルを書き換えません。
// 問題が見つかっても npm run dev は止めません（表示だけ）。
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const cwd = process.cwd();
const file = join(cwd, ".env.local");
const REQUIRED = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"];
const problems = [];
const notes = [];

function done() {
  if (problems.length === 0) {
    if (!process.argv.includes("--quiet-ok")) console.log("✓ .env.local は読み込める状態です。");
    for (const n of notes) console.log(`  ${n}`);
    return;
  }
  console.log("\n⚠ .env.local を確認してください（npm run env:check）");
  for (const p of problems) console.log(`  ・${p}`);
  for (const n of notes) console.log(`  ${n}`);
  console.log("  直したら、npm run dev を Ctrl+C で止めてから、もう一度起動してください（.env.local は起動時にしか読まれません）。\n");
}

if (!existsSync(file)) {
  const lookalikes = [".env.local.txt", "env.local", ".env.local.local", ".env.local.env", ".env"].filter((n) => existsSync(join(cwd, n)));
  if (lookalikes.includes(".env.local.txt")) {
    problems.push("ファイル名が .env.local.txt になっています。PowerShell で次を実行して名前を直してください： Rename-Item .env.local.txt .env.local");
  } else {
    problems.push(`このフォルダ（${cwd}）に .env.local がありません。README の手順2で作ってください。`);
    if (lookalikes.length) notes.push(`似た名前のファイル：${lookalikes.join("、")}`);
  }
  done();
  process.exit(0);
}

let buf = readFileSync(file);

// UTF-16（BOM あり・なし）→ UTF-8 に変換
const isUtf16le = buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe;
const isUtf16be = buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff;
const zeroBytes = buf.subarray(0, 200).filter((b) => b === 0).length;
const looksUtf16NoBom = !isUtf16le && !isUtf16be && zeroBytes > 10;
if (isUtf16le || isUtf16be || looksUtf16NoBom) {
  let text;
  if (isUtf16be) {
    const swapped = Buffer.from(buf.subarray(2));
    swapped.swap16();
    text = swapped.toString("utf16le");
  } else {
    text = buf.subarray(isUtf16le ? 2 : 0).toString("utf16le");
  }
  renameSync(file, `${file}.utf16.bak`);
  writeFileSync(file, text, "utf8");
  buf = readFileSync(file);
  notes.push(
    "→ .env.local の文字コードが UTF-16 だったため、Next.js が1行も読めない状態でした。UTF-8 に変換し直しました（元のファイルは .env.local.utf16.bak）。",
  );
}

let text = buf.toString("utf8");
if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // UTF-8 の BOM は Next.js でも問題なし
if (text.includes("\uFFFD")) problems.push("UTF-8 として読めない文字があります。エディタで「UTF-8」を選んで保存し直してください。");

const values = new Map();
for (const raw of text.split(/\r?\n/)) {
  const line = raw.trim();
  if (!line || line.startsWith("#")) continue;
  if (/[＝　]/.test(line)) {
    problems.push(`全角の「＝」や全角スペースが入っている行があります：${line.slice(0, 40)}`);
  }
  const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*)$/.exec(line);
  if (!m) {
    problems.push(`「名前=値」の形になっていない行があります：${line.slice(0, 40)}`);
    continue;
  }
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  values.set(m[1], v);
}

// supabase status -o env の名前をそのまま貼ったとき
for (const [wrong, right] of [
  ["ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
  ["PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
  ["SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
  ["API_URL", "NEXT_PUBLIC_SUPABASE_URL"],
  ["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"],
]) {
  if (values.has(wrong) && !values.get(right)) problems.push(`${wrong}= の行があります。名前を ${right}= にしてください。`);
}

for (const k of REQUIRED) {
  if (!values.has(k)) problems.push(`${k}= の行がありません。`);
  else if (!values.get(k)) problems.push(`${k}= の後ろが空です。npx supabase status で表示される値を貼ってください。`);
}

const url = values.get("NEXT_PUBLIC_SUPABASE_URL");
if (url && !/^https?:\/\/[^\s/]+/.test(url)) problems.push(`NEXT_PUBLIC_SUPABASE_URL が URL の形ではありません：${url}`);

const key = values.get("NEXT_PUBLIC_SUPABASE_ANON_KEY");
if (key) {
  let role = null;
  if (key.split(".").length === 3) {
    try {
      role = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString("utf8")).role ?? null;
    } catch {
      // JWT でなければ気にしない
    }
  }
  if (key.startsWith("sb_secret_") || role === "service_role") {
    problems.push("NEXT_PUBLIC_SUPABASE_ANON_KEY に秘密のキー（secret / service_role）が入っています。ブラウザに公開されるので、Publishable key（anon key）に差し替えてください。");
  } else if (!key.startsWith("sb_publishable_") && role !== "anon") {
    notes.push("NEXT_PUBLIC_SUPABASE_ANON_KEY が Publishable key（sb_publishable_…）にも anon key にも見えません。npx supabase status の値と見比べてください。");
  }
  if (/\s/.test(key)) problems.push("NEXT_PUBLIC_SUPABASE_ANON_KEY の途中に空白か改行が入っています。1行で貼ってください。");
}

// 公開に向けて埋める差し込み項目（手元の開発では空でよい。公開先の URL を入れたら知らせる）
const LEGAL_KEYS = [
  "NEXT_PUBLIC_OPERATOR_NAME",
  "NEXT_PUBLIC_CONTACT_EMAIL",
  "NEXT_PUBLIC_SUPABASE_REGION",
  "NEXT_PUBLIC_VERCEL_REGION",
  "NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE",
  "NEXT_PUBLIC_LEGAL_COURT",
  "NEXT_PUBLIC_BACKUP_RETENTION",
  "NEXT_PUBLIC_AFFILIATE_PROGRAMS",
];
if (values.get("NEXT_PUBLIC_SITE_URL") || values.get("SITE_INDEXING") === "on") {
  const empty = LEGAL_KEYS.filter((k) => !values.get(k));
  if (empty.length) notes.push(`公開前に埋める項目が空です（規約類・削除依頼の窓口に「未設定」と出ます）：${empty.join(", ")}`);
  const secret = values.get("REVALIDATE_SECRET") ?? "";
  if (secret.length < 16) notes.push("REVALIDATE_SECRET が空か短すぎます（16文字以上）。削除依頼で非公開にしたとき、サイトのキャッシュをすぐ消せません。");
}
const sitePassword = values.get("SITE_PASSWORD") ?? "";
if (sitePassword && sitePassword.length < 8) notes.push("SITE_PASSWORD（サイトの合言葉）が短すぎます。8文字以上にしてください。");
if (sitePassword && values.get("SITE_INDEXING") === "on") {
  notes.push("SITE_PASSWORD と SITE_INDEXING=on が両方入っています。合言葉があると検索エンジンは中を見られないので、検索に載せるときは SITE_PASSWORD を空にしてください。");
}

// 同じ名前の環境変数が OS 側で設定されていると、そちらが優先されて .env.local は無視される
for (const k of REQUIRED) {
  if (process.env[k] !== undefined && process.env[k] !== values.get(k)) {
    problems.push(`${k} が Windows などの環境変数にも設定されていて、そちらが優先されます。環境変数から消すか、同じ値にしてください。`);
  }
}

done();
