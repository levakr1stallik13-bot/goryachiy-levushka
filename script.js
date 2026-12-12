const PROMO = "LEVUSHKA-ESPRESSO";

const SIZES = {
  cup: [["S · 250 мл", 0], ["M · 350 мл", 40], ["L · 450 мл", 70]],
  shot: [["Одинарный", 0], ["Двойной", 60]],
};
const SYRUPS = [["Без сиропа", 0], ["Ваниль", 40], ["Карамель", 40], ["Лесной орех", 40], ["Кокос", 40]];

const cart = [];
let promoApplied = false;

const $ = (selector) => document.querySelector(selector);
const cartDialog = $("#cart-dialog");
const promoDialog = $("#promo-dialog");
const itemsBox = $("#cart-items");

/* ---------- Корзина ---------- */

const unitPrice = (item) =>
  item.price +
  (item.sizes ? SIZES[item.sizes][item.size][1] : 0) +
  (item.sizes === "cup" ? SYRUPS[item.syrup][1] : 0);

// Промокод делает бесплатным один эспрессо (базовую цену)
const discount = () => {
  const espresso = cart.find((item) => item.sizes === "shot");
  return promoApplied && espresso ? espresso.price : 0;
};

function select(options, value, label, onChange) {
  const element = document.createElement("select");
  element.setAttribute("aria-label", label);
  options.forEach(([name, extra], index) => {
    element.add(new Option(extra ? `${name} (+${extra} ₽)` : name, index));
  });
  element.value = value;
  element.addEventListener("change", () => onChange(Number(element.value)));
  return element;
}

function button(text, label, onClick) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = text;
  element.setAttribute("aria-label", label);
  element.addEventListener("click", onClick);
  return element;
}

function render() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const total = cart.reduce((sum, item) => sum + unitPrice(item) * item.qty, 0) - discount();

  $("#cart-count").textContent = count;
  $("#cart-total").textContent = `${total} ₽`;
  $("#cart-empty").hidden = count > 0;
  $("#order-form").hidden = count === 0;

  if (!promoApplied) $("#promo-note").textContent = "";
  else $("#promo-note").textContent = discount()
    ? `Промокод сработал: −${discount()} ₽`
    : "Промокод принят. Добавьте эспрессо, и он станет бесплатным.";

  itemsBox.replaceChildren(...cart.map((item, index) => {
    const row = document.createElement("div");
    row.className = "row";

    const title = document.createElement("strong");
    title.textContent = item.name;

    const price = document.createElement("b");
    price.textContent = `${unitPrice(item) * item.qty} ₽`;

    const options = document.createElement("div");
    options.className = "options";
    if (item.sizes) {
      options.append(select(SIZES[item.sizes], item.size, "Размер", (v) => { item.size = v; render(); }));
    }
    if (item.sizes === "cup") {
      options.append(select(SYRUPS, item.syrup, "Сироп", (v) => { item.syrup = v; render(); }));
    }

    const qty = document.createElement("div");
    qty.className = "qty";
    const number = document.createElement("span");
    number.textContent = item.qty;
    qty.append(
      button("−", "Убрать одну", () => { if (--item.qty === 0) cart.splice(index, 1); render(); }),
      number,
      button("+", "Добавить ещё", () => { item.qty++; render(); }),
    );

    row.append(title, price, options, qty);
    return row;
  }));
}

function openCart() {
  $("#success").hidden = true;
  $("#cart-view").hidden = false;
  render();
  cartDialog.showModal();
}

document.querySelectorAll(".add").forEach((addButton) => {
  addButton.addEventListener("click", () => {
    const card = addButton.closest(".card");
    cart.push({
      name: card.querySelector("h3").textContent,
      price: parseInt(card.querySelector("b").textContent, 10),
      sizes: card.dataset.sizes || "",
      size: 0,
      syrup: 0,
      qty: 1,
    });
    render();

    const cartButton = $("#cart-button");
    cartButton.classList.remove("bump");
    void cartButton.offsetWidth; // перезапуск анимации
    cartButton.classList.add("bump");

    addButton.textContent = "Добавлено ✓";
    clearTimeout(addButton.timer);
    addButton.timer = setTimeout(() => { addButton.textContent = "В корзину"; }, 1200);
  });
});

$("#cart-button").addEventListener("click", openCart);
document.querySelectorAll("dialog .close").forEach((closeButton) => {
  closeButton.addEventListener("click", () => closeButton.closest("dialog").close());
});

$("#promo-apply").addEventListener("click", () => {
  promoApplied = $("#promo-input").value.trim().toUpperCase() === PROMO;
  render();
  if (!promoApplied) $("#promo-note").textContent = "Такого промокода нет.";
});

$("#order-form").addEventListener("submit", (event) => {
  event.preventDefault();
  $("#success-text").textContent = `${$("#name").value.trim() || "Друг"}, ваш заказ на ${$("#cart-total").textContent} принят!`;
  cart.length = 0;
  promoApplied = false;
  event.target.reset();
  render();
  $("#cart-view").hidden = true;
  $("#success").hidden = false;
});

/* ---------- Неон: мигание, треск и промокод ---------- */

let audio;
let clicks = 0;
let lastClick = 0;

// Треск лампы создаётся прямо в браузере, звуковой файл не нужен
function crackle() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audio = audio || new Context();
  audio.resume();

  const length = Math.floor(audio.sampleRate * 0.9);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  // Вспышки совпадают по времени с миганием в CSS
  const bursts = [[0, 0.08], [0.14, 0.05], [0.27, 0.12], [0.5, 0.04], [0.62, 0.2]];
  bursts.forEach(([start, duration]) => {
    const from = Math.floor(start * audio.sampleRate);
    const to = Math.min(length, from + Math.floor(duration * audio.sampleRate));
    for (let i = from; i < to; i++) {
      const hum = Math.sin((2 * Math.PI * 100 * i) / audio.sampleRate) * 0.08;
      const spark = Math.random() < 0.02 ? (Math.random() * 2 - 1) * 0.6 : 0;
      data[i] = hum + spark;
    }
  });

  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start();
}

document.querySelectorAll(".neon-trigger").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    trigger.classList.remove("flash");
    void trigger.offsetWidth;
    trigger.classList.add("flash");
    crackle();

    const now = Date.now();
    clicks = now - lastClick < 1500 ? clicks + 1 : 1;
    lastClick = now;
    if (clicks === 5) {
      clicks = 0;
      $("#promo-code").textContent = PROMO;
      promoDialog.showModal();
    }
  });
});

$("#promo-use").addEventListener("click", () => {
  promoApplied = true;
  promoDialog.close();
  openCart();
});

render();
