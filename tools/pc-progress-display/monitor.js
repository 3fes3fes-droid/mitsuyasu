"use strict";
const el = (id) => document.getElementById(id),
  nf = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 1 }),
  missing = "—";
const num = (v) => (Number.isFinite(v) ? nf.format(v) : missing),
  bytes = (v) =>
    Number.isFinite(v)
      ? v >= 1073741824
        ? num(v / 1073741824) + " GiB"
        : num(v / 1048576) + " MiB"
      : missing;
const when = (t) =>
  t
    ? new Date(t * 1000).toLocaleString("ja-JP", {
        timeZone: "Asia/Tokyo",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : missing;
const period = (t) =>
  Number.isFinite(t)
    ? Math.floor(t / 86400) +
      "日 " +
      Math.floor((t % 86400) / 3600) +
      "時間 " +
      Math.floor((t % 3600) / 60) +
      "分"
    : missing;
const pct = (v) => (Number.isFinite(v) ? num(v) + "%" : missing);
const groups = {
  全件: null,
  稼働中: ["正常稼働中"],
  待機: ["待機中"],
  停止: ["停止中"],
  完了: ["完了"],
  異常: ["処理停滞", "エラー発生"],
  不明: ["状態不明"],
};
let data,
  historyData,
  selected = "全件",
  busy = false,
  histAt = 0;
function tag(n, t, cl) {
  const e = document.createElement(n);
  if (t != null) e.textContent = t;
  if (cl) e.className = cl;
  return e;
}
function fresh() {
  if (!data) return;
  const age = Date.now() / 1000 - data.ts,
    p = el("presence");
  p.textContent =
    age > 180
      ? "更新途絶 · " + Math.floor(age / 60) + "分前"
      : age < -120
        ? "端末時刻のずれ"
        : "オンライン";
  p.className = age > 180 ? "late" : "";
  el("updated").textContent = "最終観測 " + when(data.ts) + " JST";
}
function chips(id, values) {
  const e = el(id);
  e.replaceChildren(
    ...values.map(([k, v]) => {
      let s = tag("span", k);
      s.append(tag("b", v));
      return s;
    }),
  );
}
function drawHead() {
  fresh();
  const h = data.host;
  chips("resources", [
    ["CPU", pct(h.cpu)],
    ["メモリ", pct(h.mem)],
    ["ディスク稼働", pct(h.disk_busy)],
    ["受信", h.rx_rate == null ? missing : num(h.rx_rate / 1024) + " KiB/s"],
    ["送信", h.tx_rate == null ? missing : num(h.tx_rate / 1024) + " KiB/s"],
    ["起動", when(h.boot)],
  ]);
  chips(
    "disks",
    h.drives.map((d) => [
      d.name + " 空き",
      bytes(d.free) + " / " + bytes(d.total),
    ]),
  );
  chips("links", [
    ["Drive最終送信", when(data.delivery?.Drive)],
    ["サイト最終送信", when(data.delivery?.["サイト"])],
    ["通信途絶通知予定", when(data.delivery?.["通信途絶通知予定"])],
  ]);
  el("discovered").textContent = data.discovery?.length
    ? "未登録の実行候補　" + data.discovery.join("、")
    : "";
  const f = el("filters");
  f.replaceChildren(
    ...Object.entries(groups).map(([name, ss]) => {
      const n = data.jobs.filter((j) => !ss || ss.includes(j.state)).length,
        b = tag("button", name + " " + n);
      b.setAttribute("aria-pressed", String(name === selected));
      b.onclick = () => {
        selected = name;
        drawHead();
        rows();
      };
      return b;
    }),
  );
}
function rows() {
  if (!data) return;
  const opened = new Set(
      Array.from(
        el("jobs").querySelectorAll("details[open]"),
        (d) => d.dataset.id,
      ),
    ),
    q = el("search").value.trim().toLowerCase();
  const list = data.jobs.filter(
    (j) =>
      (!groups[selected] || groups[selected].includes(j.state)) &&
      (!q ||
        (j.name + " " + j.id + " " + (j.reason || ""))
          .toLowerCase()
          .includes(q)),
  );
  el("results").textContent =
    "監視対象 " + list.length + " / " + data.jobs.length;
  const result = list.map((j) => {
    const d = tag("details");
    d.dataset.id = j.id;
    d.open = opened.has(j.id);
    const s = tag("summary", null, "jobgrid");
    const n = tag("span");
    n.append(tag("b", j.name), tag("span", j.state, "pill " + j.state));
    const prog = tag("span", null, "prog");
    if (Number.isFinite(j.percent)) {
      const p = tag("progress");
      p.max = 100;
      p.value = j.percent;
      prog.append(p);
    }
    prog.append(tag("span", pct(j.percent)));
    const gain = (v) => (v == null ? missing : (v > 0 ? "+" : "") + num(v));
    s.append(
      n,
      tag("span", num(j.count)),
      tag("span", gain(j.today)),
      prog,
      tag("span", j.speed == null ? missing : num(j.speed) + "/時"),
      tag("span", when(j.last)),
    );
    const info = tag("div", null, "detail"),
      dl = tag("dl");
    for (const [k, v] of [
      ["単位", j.unit],
      ["開始", when(j.start)],
      ["稼働時間", period(j.uptime)],
      ["処理済／総数", num(j.done) + " / " + num(j.total)],
      ["残り", num(j.remaining)],
      ["本日初観測以降", gain(j.since_first_today)],
      ["昨日増／24時間差", gain(j.yesterday) + " / " + gain(j.day_change)],
      ["完了予想", when(j.eta)],
      ["最終成功", when(j.success)],
      ["次回予定", when(j.next)],
      ["エラー件数", num(j.errors)],
      ["最新エラー", j.error],
      ["保存先", j.path],
      ["計測対象容量", bytes(j.bytes)],
      ["容量の範囲", j.size_scope],
      ["確認できた更新", when(j.last)],
    ]) {
      const cell = tag("div");
      cell.append(tag("dt", k), tag("dd", v ?? missing));
      dl.append(cell);
    }
    const show = tag("button", "この処理の推移");
    show.onclick = () => {
      el("jobpick").value = j.id;
      plot();
      el("plots").scrollIntoView({ block: "center" });
    };
    info.append(tag("p", j.reason, "note"), dl, show);
    d.append(s, info);
    return d;
  });
  el("jobs").replaceChildren(
    ...(result.length ? result : [tag("p", "該当する処理はありません。")]),
  );
}
function chart(title, points, mode) {
  const fig = tag("figure"),
    caption = tag("figcaption", title),
    can = tag("canvas");
  can.setAttribute("role", "img");
  can.setAttribute("aria-label", title);
  fig.append(caption, can);
  el("plots").append(fig);
  const W = can.clientWidth || 360,
    H = 135,
    r = window.devicePixelRatio || 1;
  can.width = W * r;
  can.height = H * r;
  const c = can.getContext("2d");
  c.scale(r, r);
  c.font = "12px system-ui";
  c.fillStyle = "#405c6b";
  const vals = points.filter((p) => p[1] != null);
  if (!vals.length) {
    c.fillText("この期間の計測値はまだありません", 8, 60);
    return;
  }
  const lo = Math.min(...vals.map((p) => p[1])),
    hi = Math.max(...vals.map((p) => p[1])),
    x0 = points[0][0],
    x1 = points.at(-1)[0];
  const left = Math.min(82, Math.max(38, c.measureText(num(hi)).width + 9)),
    ww = W - left - 12,
    xx = (x) => left + ((x - x0) / (x1 - x0 || 1)) * ww,
    yy = (y) => (lo === hi ? 60 : 105 - ((y - lo) / (hi - lo)) * 78);
  for (const v of new Set([lo, hi])) {
    c.fillText(num(v), 2, yy(v) + 3);
    c.strokeStyle = "#dbe3e8";
    c.beginPath();
    c.moveTo(left, yy(v));
    c.lineTo(W - 8, yy(v));
    c.stroke();
  }
  c.strokeStyle = mode === "count" ? "#096882" : "#a34c17";
  c.fillStyle = c.strokeStyle;
  c.lineWidth = 2;
  c.beginPath();
  let prev;
  for (const [t, v] of points) {
    if (v == null) {
      prev = null;
      continue;
    }
    if (!prev || t - prev > (el("span").value === "hour" ? 1000 : 90000))
      c.moveTo(xx(t), yy(v));
    else c.lineTo(xx(t), yy(v));
    prev = t;
  }
  c.stroke();
  for (const [t, v] of vals) {
    c.beginPath();
    c.arc(xx(t), yy(v), 2, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = "#405c6b";
  const lab = (t) =>
    el("span").value === "day" ? when(t).split(" ")[0] : when(t).slice(-5);
  c.fillText(lab(x0), left, 128);
  if (x1 !== x0) c.fillText(lab(x1), W - c.measureText(lab(x1)).width - 4, 128);
  caption.textContent = title + "　最新 " + num(vals.at(-1)[1]);
}
function plot() {
  const mode = el("span").value,
    id = el("jobpick").value,
    obj = historyData?.series?.[id] || {},
    pts = obj[mode] || [];
  el("plots").replaceChildren();
  chart(
    mode === "hour" ? "累計件数" : "日別増加数",
    pts.map((p) => [p[0], p[1]]),
    "count",
  );
  chart(
    "処理速度（件／時）",
    pts.map((p) => [p[0], p[2]]),
    "speed",
  );
  el("historyinfo").textContent = historyData
    ? "履歴更新 " + when(historyData.ts) + " JST"
    : "履歴読込待ち";
}
async function get(name) {
  const r = await fetch("/api/pc-status/" + name, {
    cache: "no-store",
    redirect: "error",
  });
  if (!r.ok) {
    const e = new Error(name + " HTTP " + r.status);
    e.code = r.status;
    throw e;
  }
  return r.json();
}
async function refresh() {
  if (busy) return;
  busy = true;
  el("reload").disabled = true;
  try {
    const [a, b] = await Promise.allSettled([
      get("latest"),
      Date.now() - histAt > 60000
        ? get("history")
        : Promise.resolve(historyData),
    ]);
    if (a.status !== "fulfilled") throw a.reason;
    data = a.value;
    drawHead();
    rows();
    const pick = el("jobpick"),
      old = pick.value || "nico";
    pick.replaceChildren(...data.jobs.map((j) => new Option(j.name, j.id)));
    if (data.jobs.some((j) => j.id === old)) pick.value = old;
    let msg = (data.monitor_errors || []).join("、");
    if (b.status === "fulfilled") {
      historyData = b.value;
      if (historyData) histAt = historyData.ts * 1000;
    } else msg = [msg, "履歴の取得待ち"].filter(Boolean).join("、");
    el("error").textContent = msg;
    el("error").hidden = !msg;
    plot();
  } catch (e) {
    if (e.code === 403 || e.code === 401) {
      data = null;
      historyData = null;
      for (const id of [
        "jobs",
        "plots",
        "resources",
        "disks",
        "links",
        "filters",
        "updated",
        "historyinfo",
        "discovered",
        "results",
        "jobpick",
      ])
        el(id).replaceChildren();
      el("presence").textContent = "認証待ち";
    }
    el("error").hidden = false;
    el("error").textContent = "最新情報を取得できません。 " + (e.message || "");
    fresh();
  } finally {
    busy = false;
    el("reload").disabled = false;
  }
}
el("search").oninput = rows;
el("reload").onclick = refresh;
el("jobpick").onchange = plot;
el("span").onchange = plot;
let timer;
window.addEventListener("resize", () => {
  clearTimeout(timer);
  timer = setTimeout(plot, 150);
});
refresh();
setInterval(refresh, 60000);
setInterval(fresh, 10000);
