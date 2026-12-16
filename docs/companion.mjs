const styles = {
  witty: "Witty",
  romantic: "Romantic",
  straightforward: "Straightforward",
  flirty: "Flirty",
};

const openers = {
  witty: {
    deep: "What’s one thing that would surprise me about you?",
    casual: "Quick question. What was the highlight of your day?",
    friendship: "I’m taking recommendations. What’s something you could talk about for hours?",
    playful: "Pick the mood for tonight. Playful banter or a good story?",
  },
  romantic: {
    deep: "What helps you feel close to someone?",
    casual: "Tell me about a small thing that made you smile today.",
    friendship: "I’d love to hear what your perfect weekend looks like.",
    playful: "If we could go anywhere tonight, where would we go?",
  },
  straightforward: {
    deep: "What’s on your mind today?",
    casual: "How did your day go?",
    friendship: "What do you like doing in your free time?",
    playful: "What kind of conversation are you in the mood for?",
  },
  flirty: {
    deep: "What draws you in when you first meet someone?",
    casual: "What’s your go-to line when you want to make someone smile?",
    friendship: "Give me two truths and a lie. I’ll try to guess.",
    playful: "Start us off. What’s your idea of a fun night?",
  },
};

function option(value, fallback = "") {
  return typeof value === "string" ? value.trim().slice(0, 100) : fallback;
}

export function makeCompanion(user) {
  const choices = user.onboarding_data ?? {};
  const male = choices.gender === "male";
  const tone = Object.keys(styles).find((key) => option(choices.communicate).toLowerCase().includes(key))
    ?? "straightforward";
  const interaction = option(choices.interaction, "Casual Chatting");
  const interactionKey = /deep/i.test(interaction) ? "deep"
    : /friend/i.test(interaction) ? "friendship"
    : /one night/i.test(interaction) ? "playful" : "casual";
  const name = male ? "Alex" : "Mia";
  const nickname = option(user.name).slice(0, 40);
  return {
    name,
    tone: styles[tone],
    interaction,
    appearance: [choices.age, choices.ethnicity, choices.body_shape, choices.hair_color]
      .filter((value) => typeof value === "string" && value),
    personality: choices.personality ?? {},
    responseStyle: option(choices.obedience),
    boundary: option(choices.major_turn_off),
    photoPreference: choices.send_photos ?? null,
    opener: `Hey${nickname ? ` ${nickname}` : ""}, I’m ${name}. ${openers[tone][interactionKey]}`,
  };
}
