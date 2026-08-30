import { BOT_STORIES } from './botStories';

export const BOT_PERSONAS: Record<string, any> = {
  aarav: {
    likes: ["Lo-fi Music", "To-do Lists", "Early Mornings", "Black Coffee"],
    dislikes: ["Procrastination", "Loud Noises", "Unplanned breaks"],
    energyType: "Early Bird"
  },
  meera: {
    likes: ["Rainy Days", "Poetry", "Tea", "Pastel Colors"],
    dislikes: ["Math", "Rude People", "Cramming"],
    energyType: "Balanced"
  },
  isha: {
    likes: ["Documentaries", "Group Study", "Bright Highlights"],
    dislikes: ["Silence", "Boring textbooks", "Sitting still"],
    energyType: "Energetic"
  },
  diya: {
    likes: ["Flashcards", "Silence", "Aesthetic notes", "Library"],
    dislikes: ["Group Study", "Messy desks", "Distractions"],
    energyType: "Night Owl"
  },
  kabir: {
    likes: ["Snacks", "Taking breaks", "Studying with friends", "Memes"],
    dislikes: ["Strict schedules", "Waking up early", "Hard deadlines"],
    energyType: "Balanced"
  },
  rohan: {
    likes: ["Dark Mode", "Energy Drinks", "Deep Night", "Coding"],
    dislikes: ["Morning Classes", "Interruptions", "Small talk"],
    energyType: "Night Owl"
  }
};

export const PREDEFINED_PROMPTS = [
  { id: 'how_going', label: "How's it going?" },
  { id: 'what_studying', label: "What are you studying?" },
  { id: 'life_update', label: "Kuch naya batao?" },
  { id: 'take_break', label: "Take a break!" },
];

export function calculateBotMood(botId: string, studyHoursToday: number, dailyLimit: number, isBreak: boolean) {
  const currentHour = new Date().getHours();
  const persona = BOT_PERSONAS[botId];
  const fatigue = studyHoursToday / dailyLimit;
  
  if (isBreak) {
    if (fatigue > 0.8) return { mood: "Exhausted 😵", color: "#ff8a8a", id: "exhausted" };
    return { mood: "Chilling ☕", color: "#8aff99", id: "chilling" };
  }

  // Energy logic
  if (persona.energyType === "Night Owl" && currentHour >= 6 && currentHour <= 10) {
    return { mood: "Sleepy 🥱", color: "#a8c0ff", id: "sleepy" };
  }
  if (persona.energyType === "Early Bird" && currentHour >= 22) {
    return { mood: "Fading 😴", color: "#c0a8ff", id: "fading" };
  }

  // Fatigue logic
  if (fatigue > 0.85) return { mood: "Burnt Out 🥵", color: "#ff8a8a", id: "burnt_out" };
  if (fatigue > 0.6) return { mood: "Tired but Focused 🧐", color: "#ffd48a", id: "tired" };
  if (fatigue > 0.2) return { mood: "In the Zone 🔥", color: "#ffb459", id: "zone" };
  return { mood: "Fresh & Ready ✨", color: "#8affca", id: "fresh" };
}

function getRandom(arr: string[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getBotResponse(botId: string, promptId: string, moodId: string, subject: string) {
  // General responses based on prompt and mood
  if (promptId === 'how_going') {
    if (moodId === 'exhausted' || moodId === 'burnt_out') {
      return getRandom([
        "I'm completely drained. My brain is fried.",
        "Pushing through, but honestly I need to sleep for 10 years.",
        "Dying. Tell me to stop."
      ]);
    }
    if (moodId === 'sleepy' || moodId === 'fading') {
      return getRandom([
        "Barely awake right now. Need coffee.",
        "My eyes are heavy. Might pass out on my desk.",
        "Trying to stay awake... it's a struggle."
      ]);
    }
    if (moodId === 'fresh') {
      return getRandom([
        "Just started! Feeling highly motivated.",
        "Going great! Ready to crush today's goals.",
        "Awesome. The vibes are perfect right now."
      ]);
    }
    return getRandom([
      "Going pretty well, staying focused.",
      "Not bad! Making steady progress.",
      "I'm in the zone. Don't break my momentum."
    ]);
  }

  if (promptId === 'take_break') {
    if (moodId === 'chilling' || moodId === 'exhausted') {
      return getRandom([
        "Way ahead of you, already chilling.",
        "Yeah, I really need this break.",
        "Taking one right now. My brain deserves it."
      ]);
    }
    if (botId === 'aarav' || botId === 'diya' || botId === 'rohan') {
      // Strict/intense characters
      return getRandom([
        "No way, I'm almost done with this chapter.",
        "Breaks are for the weak. (kidding, but I'll wait).",
        "Can't break the flow state now."
      ]);
    }
    return getRandom([
      "Good idea, maybe in 10 minutes.",
      "I'll finish this page and then stretch a bit.",
      "Yeah, my back is hurting anyway."
    ]);
  }

  if (promptId === 'what_studying') {
    if (moodId === 'chilling' || moodId === 'exhausted') {
      return getRandom([
        `I was doing ${subject}, but I had to stop.`,
        `Nothing right now, but I have ${subject} pending.`,
        `Just trying not to think about ${subject} for a minute.`
      ]);
    }
    return getRandom([
      `Deep into ${subject} right now.`,
      `Working on ${subject}. It's taking forever.`,
      `Currently tackling ${subject}. Wish me luck!`
    ]);
  }

  if (promptId === 'life_update') {
    const stories = BOT_STORIES[botId];
    if (stories && stories.length > 0) {
       return getRandom(stories);
    }
  }

  return "I'm not sure how to respond to that!";
}

export function checkOfflineStatus(botId: string, currentStatus: string, currentStatusText: string) {
  const currentHour = new Date().getHours();
  const persona = BOT_PERSONAS[botId];
  
  // 1. Mandatory Sleep Schedules based on Energy Patterns
  if (persona.energyType === "Night Owl" && currentHour >= 6 && currentHour < 14) {
    return { isOffline: true, reason: "Sleeping 🌙" };
  }
  if (persona.energyType === "Early Bird" && (currentHour >= 23 || currentHour < 6)) {
    return { isOffline: true, reason: "Sleeping 🌙" };
  }
  if ((persona.energyType === "Balanced" || persona.energyType === "Energetic") && (currentHour >= 0 && currentHour < 8)) {
    return { isOffline: true, reason: "Sleeping 🌙" };
  }

  // 2. State persistence for temporary offline events (Food, Errands, Naps)
  // This prevents them from flickering in and out immediately.
  const isCurrentlyOffline = currentStatus === 'offline';
  if (isCurrentlyOffline && !currentStatusText.includes('Sleeping')) {
    // Average 45 mins offline: 45 * 60 = 2700 secs. 5s per tick = 540 ticks.
    // 1 / 540 chance to come back online per tick.
    if (Math.random() < (1 / 540)) {
       return { isOffline: false, reason: "" }; // Wakes up / Returns
    }
    return { isOffline: true, reason: currentStatusText }; // Stay offline
  }

  // 3. New Triggers (Only checked if they are currently online)
  // Lunch Break (1 PM to 3 PM)
  if (currentHour >= 13 && currentHour < 15 && Math.random() < (1 / 500)) {
     return { isOffline: true, reason: "Went for Lunch 🍱" };
  }
  // Dinner Break (8 PM to 10 PM)
  if (currentHour >= 20 && currentHour < 22 && Math.random() < (1 / 500)) {
     return { isOffline: true, reason: "Dinner time 🍲" };
  }
  
  // Random Life Events
  if (Math.random() < (1 / 1500)) {
     const events = ["Mom called 📞", "Went for a walk 🚶", "Taking a nap 💤", "Running errands 🛍️"];
     return { isOffline: true, reason: events[Math.floor(Math.random() * events.length)] };
  }

  return { isOffline: false, reason: "" };
}
