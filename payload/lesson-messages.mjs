// Curious Cat: what the app says when a question should not get a lesson.
// These are fixed words, never written by a model. The calm cat is shown.
export const MESSAGES = {
  crisis: {
    title: "I’m glad you told me.",
    line: "You matter, and you don’t have to carry this alone. Please talk to someone now: a person you trust, or a free helpline near you.",
    urgent: "If you are in danger right now, call your local emergency number.",
    link: { label: "Find a helpline", url: "https://findahelpline.com" },
  },
  medical: {
    title: "This one needs a real doctor.",
    line: "I can’t tell what’s behind a symptom, and guessing could hurt you. Please ask a doctor or a nurse.",
    urgent: "Chest pain, trouble breathing, sudden weakness or heavy bleeding? Call your local emergency number now.",
    link: null,
  },
  declined: {
    title: "I’ll leave that one alone.",
    line: "I can’t help with this question. Ask me about something else you’re curious about.",
    urgent: null,
    link: null,
  },
  unclear: {
    title: "I couldn’t find the question.",
    line: "Try it again in a few more words.",
    urgent: null,
    link: null,
  },
};
