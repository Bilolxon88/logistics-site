import { cities, statuses } from "./domain.js";
import { api, code, esc, icon, tons } from "./ui.js";
const field = (label, control) =>
  '<label class="field"><span>' + label + "</span>" + control + "</label>";
const input = (name, value, type = "text", extra = "") =>
  '<input name="' +
  name +
  '" type="' +
  type +
  '" value="' +
  esc(value) +
  '" required ' +
  (type === "number" ? 'min="1" max="1000000" step="1"' : 'maxlength="100"') +
  " " +
  extra +
  ">";
const opt = (val, label, selected) =>
  '<option value="' +
  esc(val) +
  '" ' +
  (String(selected) === String(val) ? "selected" : "") +
  ">" +
  esc(label) +
  "</option>";
function modal(title, subtitle, html) {
  const d = document.querySelector("#dialog");
  d.innerHTML =
    '<div class="dialog-head"><div><small>' +
    esc(subtitle) +
    '</small><h2 id="dialog-title">' +
    esc(title) +
    '</h2></div><button class="square close" aria-label="Yopish">' +
    icon("X", 19) +
    "</button></div>" +
    html;
  d.querySelector(".close").onclick = () => d.close();
  if (!d.open) d.showModal();
  return d;
}
export function openForm(ctx) {
  const { kind, record: r, state, notify, refresh } = ctx,
    vehicle = kind === "vehicles";
  const cityOptions = (selected) =>
    cities.map((c) => opt(c, c, selected)).join("");
  const controls = vehicle
    ? field(
        "Transport modeli",
        input("model", r?.model, "text", 'placeholder="Isuzu NPR"'),
      ) +
      field(
        "Davlat raqami",
        input("plate", r?.plate, "text", 'placeholder="01 A 123 BC"'),
      ) +
      field("Haydovchi", input("driver", r?.driver)) +
      field("Yuk sig‘imi (kg)", input("capacity", r?.capacity, "number"))
    : field(
        "Yuk nomi",
        input(
          "cargo",
          r?.cargo,
          "text",
          'placeholder="Masalan, qurilish materiallari"',
        ),
      ) +
      '<div class="pair">' +
      field(
        "Qayerdan",
        '<select name="origin">' +
          cityOptions(r?.origin ?? "Toshkent") +
          "</select>",
      ) +
      field(
        "Qayerga",
        '<select name="destination">' +
          cityOptions(r?.destination ?? "Samarqand") +
          "</select>",
      ) +
      '</div><div class="pair">' +
      field(
        "Og‘irligi (kg)",
        input("weight", r?.weight, "number", 'placeholder="5000"'),
      ) +
      field(
        "Holat",
        '<select name="status">' +
          Object.entries(statuses)
            .map(([k, v]) => opt(k, v, ctx.status ?? r?.status ?? "waiting"))
            .join("") +
          "</select>",
      ) +
      "</div>" +
      field("Transport", '<select name="vehicle_id"></select>') +
      '<div class="suggestion" id="suggest" aria-live="polite"></div>';
  const title = r
    ? vehicle
      ? "Transportni tahrirlash"
      : "Yukni tahrirlash"
    : vehicle
      ? "Transport qo‘shish"
      : "Yangi yuk";
  const d = modal(
    title,
    r ? (vehicle ? r.plate : code(r.id)) : "Logistics & Mobility",
    "<form>" +
      controls +
      '<p class="form-error" role="alert"></p><div class="dialog-actions"><button type="button" class="btn cancel">Bekor qilish</button><button class="btn primary" type="submit">' +
      icon("CircleCheck", 17) +
      " Saqlash</button></div></form>",
  );
  const form = d.querySelector("form"),
    err = form.querySelector(".form-error");
  if (!vehicle) {
    const select = form.elements.vehicle_id;
    function recommend(preferred) {
      const weight = Number(form.elements.weight.value),
        status = form.elements.status.value;
      const sorted = state.vehicles
        .filter(
          (v) =>
            v.capacity >= weight &&
            (!v.busy ||
              (r?.status === "transit" && v.id === r?.vehicle_id) ||
              (status !== "transit" && v.id === r?.vehicle_id)),
        )
        .sort((a, b) => a.capacity - b.capacity || a.id - b.id);
      const choice = sorted.find((v) => v.id === Number(preferred))?.id ?? "";
      select.innerHTML =
        opt(
          "",
          status === "waiting" ? "Keyinroq biriktirish" : "Transportni tanlang",
          choice,
        ) +
        sorted
          .map((v) =>
            opt(
              v.id,
              v.model + " · " + v.plate + " · " + tons(v.capacity),
              choice,
            ),
          )
          .join("");
      select.required = status !== "waiting";
      const hint = form.querySelector("#suggest");
      if (!weight) {
        hint.textContent =
          "Og‘irlikni kiriting. Mos transport sig‘im bo‘yicha saralanadi.";
        return;
      }
      if (!sorted.length) {
        hint.textContent = "Bu og‘irlikka mos bo‘sh transport yo‘q.";
        return;
      }
      const best = sorted[0];
      hint.innerHTML =
        icon("Gauge", 17) +
        "<span>Eng yaqin sig‘im: <b>" +
        esc(best.model) +
        "</b> · " +
        Math.round((weight / best.capacity) * 100) +
        "% bandlik</span>" +
        (select.value !== String(best.id)
          ? '<button type="button" class="text-link">Tanlash</button>'
          : "");
      const pick = hint.querySelector("button");
      if (pick) pick.onclick = () => {
        recommend(best.id);
        select.focus();
      };
    }
    recommend(r?.vehicle_id);
    form.elements.weight.oninput = () => recommend(select.value);
    form.elements.status.onchange = () => recommend(select.value);
    select.onchange = () => recommend(select.value);
  }
  form.querySelector(".cancel").onclick = () => d.close();
  form.onsubmit = async (e) => {
    e.preventDefault();
    err.textContent = "";
    const data = Object.fromEntries(new FormData(form));
    if (vehicle) data.capacity = Number(data.capacity);
    else {
      data.weight = Number(data.weight);
      data.vehicle_id = data.vehicle_id ? Number(data.vehicle_id) : null;
    }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      await api(kind + (r ? "/" + r.id : ""), r ? "PUT" : "POST", data);
      d.close();
      await refresh();
      notify("Saqlandi");
    } catch (error) {
      err.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  };
}
export function openDetails(ctx) {
  const { kind, record: r, notify, refresh, edit, complete } = ctx,
    vehicle = kind === "vehicles";
  const details = vehicle
    ? [
        ["Davlat raqami", r.plate],
        ["Haydovchi", r.driver],
        ["Sig‘imi", tons(r.capacity)],
        ["Holati", r.busy ? "Reysda" : "Bo‘sh"],
      ]
    : [
        ["Yo‘nalish", r.origin + " → " + r.destination],
        ["Og‘irligi", tons(r.weight)],
        ["Holat", statuses[r.status]],
        ["Transport", r.plate ? r.model + " · " + r.plate : "Biriktirilmagan"],
        ["Haydovchi", r.driver ?? "Biriktirilmagan"],
      ];
  const d = modal(
    vehicle ? r.model : r.cargo,
    vehicle ? "Avtopark" : code(r.id),
    "<dl>" +
      details
        .map(
          ([k, v]) =>
            "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>",
        )
        .join("") +
      "</dl>" +
      (r.status === "transit"
        ? '<button class="btn quick-complete" id="complete">' +
          icon("CheckCheck", 17) +
          " Yetkazilganini qayd etish</button>"
        : "") +
      '<p class="form-error" role="alert"></p><div class="dialog-actions"><button class="btn danger" id="delete">' +
      icon("Trash2", 16) +
      ' O‘chirish</button><button class="btn primary" id="edit">' +
      icon("Pencil", 16) +
      " Tahrirlash</button></div>",
  );
  d.querySelector("#edit").onclick = edit;
  const completeButton = d.querySelector("#complete");
  if (completeButton) completeButton.onclick = complete;
  d.querySelector("#delete").onclick = () => {
    const box = modal(
      "Yozuv o‘chirilsinmi?",
      vehicle ? r.plate : code(r.id),
      '<p class="confirm-copy">' +
        esc(vehicle ? r.model : r.cargo) +
        ' bazadan o‘chiriladi.</p><p class="form-error" role="alert"></p><div class="dialog-actions"><button class="btn cancel">Bekor qilish</button><button class="btn danger" id="confirm">O‘chirish</button></div>',
    );
    box.querySelector(".cancel").onclick = () => openDetails(ctx);
    box.querySelector("#confirm").onclick = async (e) => {
      e.target.disabled = true;
      try {
        await api(kind + "/" + r.id, "DELETE");
        box.close();
        await refresh();
        notify("Yozuv o‘chirildi");
      } catch (error) {
        box.querySelector(".form-error").textContent = error.message;
        e.target.disabled = false;
      }
    };
  };
}
