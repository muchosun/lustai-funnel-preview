import { buyerPage } from "./pages-preview.js";
const app = document.querySelector("#app");
const { view, order: orderId } = buyerPage;
const orderUrl = `/__api/orders/${encodeURIComponent(orderId ?? "")}`;
const periods = {
  Week: ["first week", "every 7 days"],
  Month: ["first month", "every month"],
  "3 Months": ["first 3 months", "every 3 months"],
};

function node(tag, value = "", className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function link(text, href, className = "secondary") {
  const anchor = node("a", text, className);
  anchor.href = href;
  return anchor;
}

function button(text, className = "button") {
  const control = node("button", text, className);
  control.type = "button";
  return control;
}

async function request(path = "", body) {
  const options = body ? {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  } : undefined;
  const response = await fetch(orderUrl + path, options);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

function money(amount, currency) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(amount);
}

function showCheckout({ plan, provider, status }) {
  if (status === "paid") {
    location.replace(buyerPage.navigate("chat", orderId));
    return;
  }
  document.title = "Checkout | LustAI";
  const [intro, cycle] = periods[plan.label] ?? [plan.label, "each billing period"];
  const summary = node("section", "", "card");
  summary.append(
    node("h2", "LustAI Premium"),
    node("p", money(plan.price, plan.currency), "price"),
    node("p", `For the ${intro}, then ${money(plan.original_price, plan.currency)} ${cycle}.`, "status"),
  );
  const message = node("p", status === "declined" ? "Test payment declined. You can try again." : "", "alert");
  message.setAttribute("role", "status");
  const confirm = button("Simulate successful payment");
  const decline = button("Simulate declined payment", "secondary");
  async function simulate(outcome) {
    confirm.disabled = decline.disabled = true;
    try {
      const { status } = await request("/simulate", { outcome });
      if (status === "paid") { location.replace(buyerPage.navigate("chat", orderId)); return; }
      message.textContent = "Test payment declined. You can try again.";
    } catch {
      message.textContent = "Couldn’t update the test payment. Try again.";
    } finally {
      confirm.disabled = decline.disabled = false;
    }
  }
  confirm.addEventListener("click", () => simulate("paid"));
  decline.addEventListener("click", () => simulate("declined"));
  app.replaceChildren(
    link("Back to plans", buyerPage.root, "back"),
    node("h1", "Checkout"),
    node("p", `${provider} · Local demo. No payment is collected.`, "status"),
    summary, message, confirm, decline,
  );
}

function showChat({ companion }) {
  document.title = `Chat with ${companion.name} | LustAI`;
  const header = node("div", "", "chat-title");
  const title = node("div");
  title.append(node("h1", companion.name), node("p", `${companion.tone} · ${companion.interaction}`, "status"));
  header.append(node("div", companion.name[0], "avatar"), title);
  const thread = node("section", "", "thread");
  thread.setAttribute("aria-label", "Conversation");
  thread.setAttribute("aria-live", "polite");
  thread.append(node("p", companion.opener, "bubble"));
  const composer = node("form", "", "composer");
  const input = node("input");
  input.placeholder = "Write a message";
  input.setAttribute("aria-label", "Write a message");
  input.maxLength = 1000;
  const send = button("Send");
  send.type = "submit";
  composer.append(input, send);
  const key = `lust-local-chat:${orderId}`;
  let transcript = [];
  try { transcript = JSON.parse(sessionStorage.getItem(key) ?? "[]"); } catch { /* use the opener */ }
  for (const text of transcript) thread.append(node("p", text, "bubble outbound"));
  composer.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    transcript.push(text);
    sessionStorage.setItem(key, JSON.stringify(transcript));
    thread.append(node("p", text, "bubble outbound"));
    input.value = "";
    input.focus();
  });
  app.replaceChildren(
    node("p", "Local chat preview", "status"), header,
    node("p", companion.appearance.join(" · "), "appearance"), thread, composer,
  );
}

try {
  if (view === "checkout") showCheckout(await request());
  else if (view === "chat") showChat(await request("/chat"));
  else throw new Error("Unknown page");
} catch {
  app.replaceChildren(
    node("h1", view === "chat" ? "Chat is unavailable" : "Checkout is unavailable"),
    node("p", view === "chat" ? "Return to checkout to confirm your test payment." : "Open checkout again from your plan."),
    link(view === "chat" ? "Back to checkout" : "Back to plans", view === "chat" ? buyerPage.navigate("checkout", orderId) : buyerPage.root),
  );
} finally {
  app.setAttribute("aria-busy", "false");
}
