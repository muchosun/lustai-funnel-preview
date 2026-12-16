import { makeCompanion } from "./companion.js";
import { plans } from "./plans.js";

const root = new URL("./", import.meta.url);
const storage = "lustai-buyer-preview-v1";
const freshState = () => ({ users: {}, devices: {}, orders: {}, active: {} });
let state;
try { state = JSON.parse(sessionStorage.getItem(storage)) ?? freshState(); }
catch { state = freshState(); }

const save = () => sessionStorage.setItem(storage, JSON.stringify(state));
const read = (object, key) => Object.hasOwn(object, key) ? object[key] : undefined;
const response = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
const navigate = (view, order) => {
  const url = new URL("payment.html", root);
  url.search = new URLSearchParams({ view, order });
  return url.href;
};

function handle(path, method, headers, body) {
  const userId = headers.get("Authorization")?.replace(/^Bearer /, "");
  let user = read(state.users, userId);

  if (path === "/v1/users" && method === "POST") {
    user ??= read(state.users, read(state.devices, body.vendor_id));
    if (!user) {
      user = {
        id: crypto.randomUUID(), name: "", email: null, balance: 0, segments: {},
        categories: [], selected_categories: [], is_registered: false, is_onboarded: false,
        onboarding_data: {}, has_subscription: false, unseen_messages_count: 0, nsfw: "on",
      };
      state.users[user.id] = user;
    }
    if (body.vendor_id) state.devices[body.vendor_id] = user.id;
    if (typeof body.name === "string") user.name = body.name.slice(0, 40);
    if (body.email) user.email = "buyer-preview@example.invalid";
    Object.assign(user.onboarding_data, body.onboarding_data);
    user.is_onboarded = !!user.onboarding_data.onboarded;
    user.is_registered = !!user.email;
    save();
    return response({ user });
  }
  if (path === "/v1/me") return user ? response({ user }) : response({}, 401);
  if (path === "/v1/me/vendors" || path === "/v1/me/pinned-twins") return response({ local: true });
  if (path === "/v1/subscription") return response({ subscription: null });
  if (path === "/v1/twins/discover") return response({ twins: [], categories: [] });
  if (path === "/plans") return response({ subscriptions: plans, coins: [] });
  if (path === "/orders" && method === "POST") {
    if (!user?.is_onboarded || !user.is_registered) return response({}, 403);
    const plan = plans.find(({ id }) => id === body.planId);
    if (!plan) return response({}, 400);
    const key = `${user.id}/${plan.id}`;
    const id = read(state.active, key) ?? crypto.randomUUID();
    state.active[key] = id;
    state.orders[id] ??= { plan, status: "pending", companion: makeCompanion(user) };
    save();
    return response({ checkoutPath: navigate("checkout", id) }, 201);
  }
  const match = /^\/orders\/([0-9a-f-]+)(\/simulate|\/chat)?$/.exec(path);
  const order = match && read(state.orders, match[1]);
  if (!order) return response({}, 404);
  if (match[2] === "/simulate" && method === "POST") {
    if (!["paid", "declined"].includes(body.outcome)) return response({}, 400);
    if (order.status !== "paid") order.status = body.outcome;
    save();
    return response({ status: order.status });
  }
  if (match[2] === "/chat" && method === "GET") {
    return order.status === "paid" ? response({ companion: order.companion }) : response({}, 403);
  }
  return response({ plan: order.plan, status: order.status, provider: "PagatorPay" });
}

const network = window.fetch.bind(window);
window.fetch = async (input, options) => {
  const url = new URL(typeof input === "string" ? input : input.url, location.href);
  if (url.origin !== location.origin) return response({}, 403);
  if (url.pathname === "/__local/events") return response({});
  if (url.pathname.startsWith("/__api/")) {
    const body = options?.body ? JSON.parse(options.body) : {};
    return handle(url.pathname.slice("/__api".length), options?.method ?? "GET",
      new Headers(options?.headers), body);
  }
  return network(input, options);
};

const params = new URLSearchParams(location.search);
export const buyerPage = {
  root: root.href,
  order: params.get("order"),
  view: params.get("view"),
  navigate,
};
