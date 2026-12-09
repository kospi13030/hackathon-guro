// data1004/ 의 엑셀 → src/data/clients.json
// 사용: npm run data:convert  (추가 패키지 없음 — Node 내장 zlib 으로 xlsx(zip)를 읽는다)
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA_DIR = path.join(ROOT, "data1004");
const OUT = path.join(ROOT, "src", "data", "clients.json");

// ---------- xlsx 읽기 ----------

/** zip 파일 → { 파일경로: Buffer } */
function unzip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error("zip 형식이 아닙니다");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = {};
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    const lNameLen = buf.readUInt16LE(local + 26);
    const lExtraLen = buf.readUInt16LE(local + 28);
    const start = local + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(start, start + size);
    files[name] = method === 0 ? raw : inflateRawSync(raw);
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

const decode = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");

const colIndex = (letters) => [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

/** xlsx → { 시트이름: 행[] (행 = 셀 값 배열) } */
function readWorkbook(file) {
  const files = unzip(readFileSync(file));
  const text = (name) => files[name]?.toString("utf8") ?? "";
  const shared = [...text("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
    decode([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")),
  );
  const rels = Object.fromEntries(
    [...text("xl/_rels/workbook.xml.rels").matchAll(/<Relationship [^>]*?Id="([^"]+)"[^>]*?Target="([^"]+)"/g)].map(
      (m) => [m[1], m[2].replace(/^\/?xl\//, "")],
    ),
  );
  const sheets = {};
  for (const m of text("xl/workbook.xml").matchAll(/<sheet [^>]*?name="([^"]+)"[^>]*?r:id="([^"]+)"/g)) {
    const xml = text("xl/" + rels[m[2]]);
    const rows = [];
    for (const r of xml.matchAll(/<row [^>]*?r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const c of r[2].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const type = /t="(\w+)"/.exec(c[2])?.[1];
        const body = c[3] ?? "";
        let value = null;
        if (type === "inlineStr") value = decode([...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join(""));
        else {
          const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
          if (v === undefined) value = null;
          else if (type === "s") value = shared[Number(v)];
          else if (type === "str" || type === "e") value = decode(v);
          else if (type === "b") value = v === "1";
          else value = Number(v);
        }
        row[colIndex(c[1])] = value;
      }
      rows[Number(r[1]) - 1] = row;
    }
    sheets[decode(m[1])] = rows;
  }
  return sheets;
}

/** 머리글 행(header) 기준으로 객체 배열. 머리글의 줄바꿈 · 공백은 제거해서 키로 쓴다 */
function table(rows, headerRow = 0) {
  const header = (rows[headerRow] ?? []).map((h) => (h == null ? null : String(h).replace(/\s+/g, "")));
  return rows
    .slice(headerRow + 1)
    .filter((r) => r && r.some((v) => v !== null && v !== undefined && v !== ""))
    .map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? null]).filter(([h]) => h)));
}

// ---------- 변환 ----------

const latest = (prefix) => {
  const f = readdirSync(DATA_DIR)
    .filter((n) => n.startsWith(prefix) && n.endsWith(".xlsx"))
    .sort()
    .at(-1);
  if (!f) throw new Error(`${DATA_DIR} 에 ${prefix}*.xlsx 가 없습니다`);
  return path.join(DATA_DIR, f);
};

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v) => (v == null || v === "" ? null : String(v));
const verdict = (v) => {
  const s = str(v)?.trim() ?? "";
  for (const k of ["양호", "주의", "위험"]) if (s.startsWith(k)) return k;
  return null;
};

const diagFile = latest("오리온고객_경영진단_");
const tradeFile = latest("오리온이엔씨_거래기업_");
const diag = readWorkbook(diagFile);
const trade = readWorkbook(tradeFile);

const list = table(diag["고객목록"]);
const groups = table(diag["거래기업_5그룹"], 1);
const fin = table(diag["재무_연간"]);
const cash = table(diag["현금흐름"]);
const risks = table(diag["리스크신호"]);
const traded = table(trade["거래기업목록"]);

const byCode = (rows) => {
  const m = new Map();
  for (const r of rows) {
    const k = str(r["종목코드"]);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
};
const groupBy = byCode(groups);
const finBy = byCode(fin);
const cashBy = byCode(cash);
const riskBy = byCode(risks);
const tradedBy = byCode(traded);

const companies = list.map((r) => {
  const code = str(r["종목코드"]);
  const g = groupBy.get(code)?.[0];
  const t = tradedBy.get(code)?.[0];
  const cashType = str(r["현금흐름유형"]);
  const [cashVerdictText, ...cashDesc] = (cashType ?? "").split(" — ");
  return {
    corpCode: str(r["법인코드"]),
    stockCode: code,
    name: str(r["회사명"]),
    index: str(r["구분"]),
    market: str(r["시장"]),
    ceo: str(r["대표자"]),
    industryCode: str(r["업종코드"]),
    fiscalMonth: str(r["결산월"]),
    basis: str(r["재무기준"]),
    latestYear: num(r["최근사업연도"]),
    status: str(r["상태"]),
    dartUrl: str(r["DART원문"]),
    trade: {
      amount: num(r["거래금액(억원·가상)"]) ?? 0,
      rank: num(t?.["순위"]),
      share: num(t?.["비중"]),
      cumulativeShare: num(t?.["누적비중"]),
    },
    // 최근 사업연도 — 금액 억원, 비율 소수
    latest: {
      revenue: num(r["매출액(억원)"]),
      operatingIncome: num(r["영업이익(억원)"]),
      netIncome: num(r["당기순이익(억원)"]),
      totalAssets: num(r["자산총계(억원)"]),
      totalEquity: num(r["자본총계(억원)"]),
      revenueGrowth: num(r["매출성장률"]),
      revenueCagr4y: num(r["연평균성장률(4년)"]),
      operatingMargin: num(r["영업이익률"]),
      netMargin: num(r["순이익률"]),
      debtRatio: num(r["부채비율"]),
      currentRatio: num(r["유동비율"]),
      equityRatio: num(r["자기자본비율"]),
      roe: num(r["ROE"]),
      roa: num(r["ROA"]),
      operatingCashFlow: num(r["영업현금흐름(억원)"]),
      freeCashFlow: num(r["잉여현금흐름(억원)"]),
    },
    verdicts: {
      growth: verdict(r["성장성"]),
      profitability: verdict(r["수익성"]),
      stability: verdict(r["안정성"]),
      cashFlow: verdict(cashVerdictText),
    },
    cashFlowType: cashDesc.join(" — ") || null,
    // 엑셀에 있는 5그룹(거래 기업만). 앱은 판정값으로 모든 기업의 5그룹을 다시 계산하고, 이 값과 대조한다.
    sheetSegment: g ? { group: num(g["그룹"]), name: str(g["그룹명"]), score: num(g["점수(8점)"]) } : null,
    weakPoints: str(g?.["약한항목"] ?? t?.["약한항목"]),
    financials: (finBy.get(code) ?? [])
      .map((f) => ({
        year: num(f["사업연도"]),
        basis: str(f["기준"]),
        revenue: num(f["매출액(백만원)"]),
        operatingIncome: num(f["영업이익(백만원)"]),
        netIncome: num(f["당기순이익(백만원)"]),
        totalAssets: num(f["자산총계(백만원)"]),
        totalLiabilities: num(f["부채총계(백만원)"]),
        totalEquity: num(f["자본총계(백만원)"]),
        currentAssets: num(f["유동자산(백만원)"]),
        currentLiabilities: num(f["유동부채(백만원)"]),
        capitalStock: num(f["자본금(백만원)"]),
        revenueGrowth: num(f["매출성장률"]),
        operatingMargin: num(f["영업이익률"]),
        netMargin: num(f["순이익률"]),
        debtRatio: num(f["부채비율"]),
        currentRatio: num(f["유동비율"]),
        equityRatio: num(f["자기자본비율"]),
        roe: num(f["ROE"]),
        roa: num(f["ROA"]),
      }))
      .sort((a, b) => a.year - b.year),
    cashFlows: (cashBy.get(code) ?? [])
      .map((c) => ({
        year: num(c["사업연도"]),
        operating: num(c["영업활동(백만원)"]),
        investing: num(c["투자활동(백만원)"]),
        financing: num(c["재무활동(백만원)"]),
        capex: num(c["유형자산취득(백만원)"]),
        freeCashFlow: num(c["잉여현금흐름(백만원)"]),
        endingCash: num(c["기말현금(백만원)"]),
        verdict: verdict(c["유형판정"]),
        type: str(c["현금흐름유형"]),
      }))
      .sort((a, b) => a.year - b.year),
    risks: (riskBy.get(code) ?? []).map((s) => ({
      year: num(s["사업연도"]),
      area: str(s["영역"]),
      severity: str(s["심각도"]),
      message: str(s["신호"]),
    })),
  };
});

const missing = companies.filter((c) => !c.corpCode || !c.name);
if (missing.length) throw new Error(`법인코드 · 회사명이 없는 행: ${missing.length}`);

const summaryTitle = str(diag["요약"]?.[1]?.[0]);
const notes = (diag["설명"] ?? []).map((r) => str(r?.[0])).filter(Boolean).slice(1);

const out = {
  source: {
    diagnosisFile: path.basename(diagFile),
    tradeFile: path.basename(tradeFile),
    generatedNote: summaryTitle,
  },
  notes,
  companies,
};

mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
const tradedCount = companies.filter((c) => c.trade.amount > 0).length;
console.log(
  `${path.relative(ROOT, OUT)} — 기업 ${companies.length}곳 (거래 ${tradedCount} · 공략대상 ${companies.length - tradedCount})`,
);
