(() => {
  let starting = false;
  window.lustCheckout = {
    async start(planId, userId) {
      if (starting || !planId || !userId) return;
      const button = document.activeElement;
      if (button instanceof HTMLButtonElement) button.disabled = true;
      starting = true;
      try {
        const response = await fetch("/__api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${userId}` },
          body: JSON.stringify({ planId }),
        });
        if (!response.ok) throw new Error("Checkout could not start.");
        const { checkoutPath } = await response.json();
        window.location.assign(checkoutPath);
      } catch {
        if (button instanceof HTMLButtonElement) {
          button.disabled = false;
          let feedback = button.parentElement.querySelector("[data-checkout-error]");
          if (!feedback) {
            feedback = document.createElement("p");
            feedback.setAttribute("role", "alert");
            feedback.setAttribute("data-checkout-error", "");
            button.after(feedback);
          }
          feedback.textContent = "Couldn’t open checkout. Please try again.";
        }
      } finally {
        starting = false;
      }
    },
  };
})();
