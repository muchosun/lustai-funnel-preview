/* Loaded before the captured client. No production API or telemetry is contacted. */
(() => {
  const events = [];
  const noop = () => {};
  window.__LOCAL_RESEARCH__ = { offline: true, events };
  window.__localTelemetry = new Proxy({}, {
    get: (_, name) => (...args) => { events.push({ name, args }); },
  });
  window.fbq = noop;
  window.gtag = noop;
  window.dataLayer = [];
  window.ttq = new Proxy({}, { get: () => noop });
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input, options) => {
    const url = new URL(typeof input === "string" ? input : input.url, location.href);
    if (url.origin !== location.origin && !["blob:", "data:"].includes(url.protocol)) {
      events.push({ name: "blocked-external-fetch", host: url.hostname });
      return Promise.resolve(new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }));
    }
    return originalFetch(input, options);
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, address, ...args) {
    const url = new URL(address, location.href);
    const localAddress = url.origin === location.origin ? address : "/__local/events";
    return open.call(this, method, localAddress, ...args);
  };
  navigator.sendBeacon = () => true;
  if (new URLSearchParams(location.search).get("reset") === "1") {
    localStorage.removeItem("device_id");
    const clean = new URL(location.href);
    clean.searchParams.delete("user_id");
    clean.searchParams.delete("reset");
    history.replaceState(null, "", clean.pathname + clean.search);
  }
})();
