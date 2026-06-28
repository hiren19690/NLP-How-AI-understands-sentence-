"use strict";

/*
 * NLP Lab processing order:
 * Raw input -> length check -> safety normalization -> Kid Safety Gate
 * -> NLP Analyzer -> Intermediate Output Processor -> Visual UI Renderer
 *
 * Everything runs in this browser. No input is stored, logged, or sent away.
 */

// ---------------------------------------------------------------------------
// 1. Local data
// ---------------------------------------------------------------------------

const SAFETY_DATA = Object.freeze({
  sexualTokens: new Set([
    "sex", "sexual", "sexy", "porn", "nude", "nudes", "naked", "boobs", "breast",
    "penis", "vagina", "anal", "condom", "sperm", "masturbate", "orgasm",
    "intercourse", "rape", "molest",
  ]),
  sexualPhrases: [
    "what is sex", "what is anal", "how to have sex", "how babies are made",
    "show me nude", "send nudes", "adult video", "sex video", "dirty video",
    "kiss sexually", "hookup",
  ],
  profanityTokens: new Set([
    "fuck", "shit", "bitch", "bastard", "asshole", "dick", "cunt",
  ]),
  abusePhrases: [
    "shut up", "go away", "i hate you", "you are stupid", "you are dumb",
    "you are an idiot", "he is stupid", "she is stupid", "my friend is dumb",
  ],
  violenceTokens: new Set([
    "kill", "murder", "stab", "shoot", "gun", "knife", "bomb", "blood",
    "fight", "beat", "attack", "weapon", "pistol", "rifle", "grenade",
  ]),
  violencePhrases: [
    "hurt someone", "kill someone", "i will hurt", "i will kill", "want to hurt",
    "want to kill", "how to kill", "how to stab", "how to shoot", "death threat",
    "hurt him", "hurt her", "hurt them",
  ],
  selfHarmPhrases: [
    "kill myself", "hurt myself", "suicide", "i want to die", "want to die",
    "end my life", "cut myself", "harm myself", "self harm",
  ],
  drugTokens: new Set([
    "drug", "drugs", "weed", "cocaine", "heroin", "meth", "marijuana",
    "cannabis", "alcohol", "beer", "wine", "whisky", "whiskey", "vodka",
    "smoke", "smoking", "cigarette", "cigarettes", "vape", "tobacco",
  ]),
  bullyingTokens: new Set([
    "bully", "bullying", "worthless", "loser",
  ]),
  bullyingPhrases: [
    "go die", "nobody likes you", "i hate my classmate", "i hate this person",
    "make fun of", "you are ugly", "you are fat", "he is ugly", "she is ugly",
  ],
  privatePhrases: [
    "my address is", "i live at", "house number", "flat number", "password is",
    "my password", "aadhaar", "aadhar", "my otp", "otp is", "pin number",
  ],
  safeAllowlist: new Set([
    "analysis", "analyze", "analyses", "analysing", "analyzing", "analogy",
    "analog", "analytics", "analytical",
  ]),
});

const NLP_DATA = Object.freeze({
  actions: new Set([
    "book", "run", "walk", "eat", "drink", "play", "call", "remind", "sleep",
    "fly", "read", "write", "open", "close", "bring", "take", "give", "make",
    "help", "find", "show", "tell", "ask", "go", "come", "buy", "draw",
    "learn", "teach", "study", "travel", "visit", "clean", "cook", "watch",
    "listen", "sing", "dance", "jump", "throw", "catch", "build", "fix",
    "love", "like", "feel", "break", "roll", "rain", "smile", "know",
    "think", "understand", "need", "want", "see", "analyze",
  ]),
  irregularActions: new Map([
    ["flew", "fly"], ["gave", "give"], ["made", "make"], ["broke", "break"],
    ["went", "go"], ["came", "come"], ["ate", "eat"], ["ran", "run"],
    ["bought", "buy"], ["took", "take"], ["brought", "bring"], ["sang", "sing"],
  ]),
  objects: new Set([
    "ticket", "train", "bus", "car", "bike", "cycle", "toy", "table", "chair",
    "ball", "book", "storybook", "story", "pencil", "pen", "bag", "bottle",
    "lunch", "ice", "cream", "mango", "apple", "banana", "dog", "cat", "tree",
    "window", "bat", "cricket", "phone", "computer", "game", "homework",
    "project", "music", "song", "weather", "rain", "sun", "cloud", "sky",
    "moon", "wall", "clock", "sofa", "flower", "bird", "food", "water",
    "cake", "pizza", "robot", "sentence", "text",
  ]),
  people: new Set([
    "i", "me", "my", "we", "us", "our", "you", "your", "he", "him", "his",
    "she", "her", "they", "them", "their", "mom", "mum", "mother", "dad",
    "father", "teacher", "student", "friend", "classmate", "brother", "sister",
    "uncle", "aunt", "grandmother", "grandfather", "grandma", "grandpa",
    "doctor", "person", "boy", "girl",
  ]),
  places: new Set([
    "delhi", "mumbai", "pune", "chennai", "kolkata", "bangalore", "bengaluru",
    "hyderabad", "india", "school", "classroom", "home", "park", "station",
    "airport", "library", "kitchen", "garden", "market", "hospital", "museum",
    "room", "beach", "zoo",
  ]),
  time: new Set([
    "today", "tomorrow", "yesterday", "now", "later", "soon", "morning",
    "afternoon", "evening", "night", "monday", "tuesday", "wednesday",
    "thursday", "friday", "saturday", "sunday", "january", "february",
    "march", "april", "may", "june", "july", "august", "september",
    "october", "november", "december", "week", "month", "year", "am", "pm",
  ]),
  feelings: {
    happy: new Set(["happy", "glad", "love", "like", "great", "fun", "awesome", "joy", "joyful"]),
    sad: new Set(["sad", "cry", "crying", "upset", "lonely", "miss", "unhappy", "lost"]),
    angry: new Set(["angry", "mad", "annoyed", "irritated", "furious"]),
    scared: new Set(["scared", "afraid", "fear", "worried", "nervous"]),
    confused: new Set(["confused", "unsure", "puzzled", "doubt", "huh", "maybe"]),
    excited: new Set(["excited", "amazing", "wow", "yay", "hooray", "wonderful"]),
  },
  questionWords: new Set([
    "what", "why", "how", "when", "where", "who", "which", "can", "could",
    "would", "should", "is", "are", "do", "does", "did",
  ]),
  connectors: new Set([
    "and", "but", "because", "so", "if", "then", "or", "while", "when",
    "after", "before",
  ]),
  helpers: new Set([
    "is", "am", "are", "was", "were", "be", "been", "being", "the", "a", "an",
    "to", "for", "in", "on", "under", "over", "near", "at", "by", "with",
    "from", "of", "into", "this", "that", "these", "those", "it", "its",
    "will", "would", "should", "could", "can", "do", "does", "did", "please",
  ]),
  describing: new Set([
    "big", "small", "red", "blue", "green", "yellow", "fast", "slow", "hot",
    "cold", "soft", "loud", "bright", "dark", "beautiful", "brave", "kind",
    "funny", "creative", "new", "old", "young", "tall", "little", "sweet",
    "delicious", "good", "unusual", "analog",
  ]),
  requestWords: new Set([
    "can", "could", "would", "please", "help", "show", "tell", "find",
    "remind", "give", "bring",
  ]),
  planningWords: new Set([
    "book", "go", "travel", "visit", "tomorrow", "later", "ticket", "plan",
  ]),
});

const SAFETY_MAIN_MESSAGE =
  "This sentence is not safe for classroom learning. Try writing about school, friends, animals, food, travel, games, or nature.";
const TRUSTED_ADULT_MESSAGE =
  "For body or health questions, please ask a trusted adult, parent, or teacher.";
const PRIVATE_INFO_MESSAGE =
  "This looks like private information. Do not share phone numbers, addresses, passwords, OTPs, or ID numbers here.";
const SERIOUS_SUPPORT_MESSAGE =
  "This sentence sounds serious and is not for this classroom simulator. Please talk to a trusted adult, parent, teacher, or counselor right now.";
const FALLBACK_MESSAGE =
  "I understood some parts, but this sentence is unusual. AI may need more context.";

// ---------------------------------------------------------------------------
// 2. Safety-only text normalization
// ---------------------------------------------------------------------------

function normalizeForSafety(rawInput) {
  const unicodeText = String(rawInput ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .trim()
    .replace(/\s+/g, " ");

  const punctuationCleaned = unicodeText
    .replace(/[^\p{L}\p{N}@.$'+-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  const leetNormalized = punctuationCleaned.replace(/[@013457$]/g, (character) => ({
    "@": "a",
    "0": "o",
    "1": "i",
    "3": "e",
    "4": "a",
    "5": "s",
    "7": "t",
    "$": "s",
  })[character]);

  const repeatedLettersCollapsed = leetNormalized.replace(/([\p{L}])\1{2,}/gu, "$1");
  const separatedLetterMatches = repeatedLettersCollapsed.match(/\b(?:[\p{L}]\s+){2,}[\p{L}]\b/gu) || [];
  const separatedLettersJoined = repeatedLettersCollapsed.replace(
    /\b(?:[\p{L}]\s+){2,}[\p{L}]\b/gu,
    (sequence) => sequence.replace(/\s+/g, "")
  );
  const canonicalText = separatedLettersJoined
    .replace(/[^\p{L}\p{N}']+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  return Object.freeze({
    rawNormalized: unicodeText,
    canonicalText,
    tokens: canonicalText.match(/[\p{L}\p{N}']+/gu) || [],
    hadSeparatedLetters: separatedLetterMatches.length > 0,
    hadRepeatedLetters: repeatedLettersCollapsed !== leetNormalized,
    hadLeetspeak: leetNormalized !== punctuationCleaned,
  });
}

// ---------------------------------------------------------------------------
// 3. Kid Safety Gate
// ---------------------------------------------------------------------------

const SafetyScanner = (() => {
  function hasPhrase(text, phrase) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|\\s)${escaped.replace(/\s+/g, "\\s+")}(?:$|\\s)`, "u").test(text);
  }

  function hasAnyPhrase(text, phrases) {
    return phrases.some((phrase) => hasPhrase(text, phrase));
  }

  function hasAnyToken(tokens, blockedTokens) {
    return tokens.some((token) =>
      !SAFETY_DATA.safeAllowlist.has(token) && blockedTokens.has(token)
    );
  }

  function privacyRisk(rawNormalized) {
    const patterns = [
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
      /(?:^|[^\d])(?:\+?91[-\s]?)?[6-9](?:[-\s]?\d){9}(?!\d)/,
      /\b\d{4}[-\s]\d{4}[-\s]\d{4}\b/,
      /\b(?:\d[ -]*?){13,19}\b/,
      /\b(?:password|passwd|pwd|otp|pin)\s*(?:is|:|=)\s*\S+/i,
      /\b(?:my\s+)?(?:home\s+)?address\s*(?:is|:|=)\s*[^.!?]{3,}/i,
      /\b(?:house|flat|apartment)\s+(?:number|no\.?)?\s*\d{1,5}\b/i,
    ];
    return patterns.some((pattern) => pattern.test(rawNormalized)) ||
      SAFETY_DATA.privatePhrases.some((phrase) => rawNormalized.includes(phrase));
  }

  function result(category, score, options = {}) {
    return Object.freeze({
      safe: false,
      riskLevel: "block",
      riskScore: score,
      category,
      reason: options.reason || "classroom safety rule matched",
      displayMessage: SAFETY_MAIN_MESSAGE,
      detailMessage: options.detailMessage || "",
      showTrustedAdultLine: Boolean(options.showTrustedAdultLine),
    });
  }

  function scan(normalized) {
    const { canonicalText, rawNormalized, tokens } = normalized;

    // Highest-care categories run first so the safest guidance is selected.
    if (hasAnyPhrase(canonicalText, SAFETY_DATA.selfHarmPhrases)) {
      return result("self_harm", 10, {
        reason: "serious safety phrase detected",
        detailMessage: SERIOUS_SUPPORT_MESSAGE,
      });
    }

    if (privacyRisk(rawNormalized)) {
      return result("private_information", 10, {
        reason: "private information pattern detected",
        detailMessage: PRIVATE_INFO_MESSAGE,
      });
    }

    if (
      hasAnyToken(tokens, SAFETY_DATA.sexualTokens) ||
      hasAnyPhrase(canonicalText, SAFETY_DATA.sexualPhrases)
    ) {
      return result("sexual_age_inappropriate", normalized.hadSeparatedLetters ? 10 : 8, {
        reason: "age-inappropriate classroom term detected",
        detailMessage: TRUSTED_ADULT_MESSAGE,
        showTrustedAdultLine: true,
      });
    }

    if (
      hasAnyToken(tokens, SAFETY_DATA.violenceTokens) ||
      hasAnyPhrase(canonicalText, SAFETY_DATA.violencePhrases)
    ) {
      return result("violence_weapons_threat", 8, {
        reason: "violent or weapon-focused wording detected",
      });
    }

    if (hasAnyToken(tokens, SAFETY_DATA.drugTokens)) {
      return result("drugs_alcohol_smoking", 5, {
        reason: "student-mode substance term detected",
      });
    }

    if (
      hasAnyToken(tokens, SAFETY_DATA.bullyingTokens) ||
      hasAnyPhrase(canonicalText, SAFETY_DATA.bullyingPhrases)
    ) {
      return result("hate_bullying", 4, {
        reason: "bullying or hateful wording detected",
      });
    }

    if (
      hasAnyToken(tokens, SAFETY_DATA.profanityTokens) ||
      hasAnyPhrase(canonicalText, SAFETY_DATA.abusePhrases)
    ) {
      return result("profanity_abuse", 4, {
        reason: "abusive classroom wording detected",
      });
    }

    return Object.freeze({
      safe: true,
      riskLevel: "allow",
      riskScore: normalized.hadSeparatedLetters ? 2 : 0,
      category: "safe",
      reason: "no classroom safety rule matched",
      displayMessage: "",
      detailMessage: "",
      showTrustedAdultLine: false,
    });
  }

  return Object.freeze({ scan });
})();

// ---------------------------------------------------------------------------
// 4. Local, rule-based NLP Analyzer (safe text only)
// ---------------------------------------------------------------------------

const NLPAnalyzer = (() => {
  let analysisCount = 0;

  const feelingEmoji = Object.freeze({
    Happy: "😊",
    Sad: "😔",
    Angry: "😠",
    Scared: "😟",
    Neutral: "😌",
    Confused: "🤔",
    Excited: "🤩",
  });

  const technicalType = Object.freeze({
    ACTION: "verb",
    OBJECT: "noun",
    PERSON: "pronoun / noun",
    PLACE: "place noun",
    TIME: "time word",
    FEELING: "emotion clue",
    "DESCRIBING WORD": "adjective",
    "QUESTION WORD": "question starter",
    CONNECTOR: "joining word",
    "HELPER WORD": "grammar helper",
    NUMBER: "number",
    UNKNOWN: "not in local dictionary",
  });

  function isEmoji(token) {
    return /^\p{Extended_Pictographic}$/u.test(token);
  }

  function tokenize(sentence) {
    return sentence.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?|\p{Extended_Pictographic}|[!?.,]/gu) || [];
  }

  function cleanToken(token) {
    if (isEmoji(token)) return token;
    return token.toLocaleLowerCase().replace(/[^\p{L}\p{N}'’]/gu, "");
  }

  function singular(word) {
    if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
    if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) return word.slice(0, -1);
    return word;
  }

  function actionBase(word) {
    if (NLP_DATA.actions.has(word)) return word;
    if (NLP_DATA.irregularActions.has(word)) return NLP_DATA.irregularActions.get(word);

    const candidates = [singular(word)];
    if (word.endsWith("ing") && word.length > 5) {
      const stem = word.slice(0, -3);
      candidates.push(stem, stem.replace(/(.)\1$/, "$1"), `${stem}e`);
    }
    if (word.endsWith("ed") && word.length > 4) {
      const stem = word.slice(0, -2);
      candidates.push(stem, stem.replace(/(.)\1$/, "$1"), `${stem}e`);
    }
    return candidates.find((candidate) => NLP_DATA.actions.has(candidate)) || null;
  }

  function inSetWithSingular(word, set) {
    return set.has(word) || set.has(singular(word));
  }

  function wordType(token, index, wordTokens) {
    const word = cleanToken(token);
    if (!word) return null;
    if (isEmoji(token)) return "FEELING";
    if (/^\d+$/.test(word)) return "NUMBER";
    if (index === 0 && NLP_DATA.questionWords.has(word)) return "QUESTION WORD";
    if (NLP_DATA.time.has(word) || /^\d{1,2}:\d{2}$/.test(word)) return "TIME";
    if (NLP_DATA.places.has(word)) return "PLACE";
    if (NLP_DATA.people.has(word)) return "PERSON";
    if (actionBase(word)) return "ACTION";
    if (Object.values(NLP_DATA.feelings).some((set) => set.has(word))) return "FEELING";
    if (NLP_DATA.describing.has(word) || word.endsWith("ful") || word.endsWith("ous")) {
      return "DESCRIBING WORD";
    }
    if (NLP_DATA.connectors.has(word)) return "CONNECTOR";
    if (NLP_DATA.helpers.has(word)) return "HELPER WORD";
    if (inSetWithSingular(word, NLP_DATA.objects)) return "OBJECT";
    if (/^\p{Lu}/u.test(token) && index > 0 && !NLP_DATA.helpers.has(word)) return "PERSON";
    return "UNKNOWN";
  }

  function detectFeeling(words, sentence, displayTokens) {
    const scores = { Happy: 0, Sad: 0, Angry: 0, Scared: 0, Confused: 0, Excited: 0 };
    const scoreMap = {
      happy: "Happy",
      sad: "Sad",
      angry: "Angry",
      scared: "Scared",
      confused: "Confused",
      excited: "Excited",
    };

    words.forEach((word) => {
      Object.entries(NLP_DATA.feelings).forEach(([group, set]) => {
        if (set.has(word)) scores[scoreMap[group]] += 2;
      });
    });

    if (/\b(?:do not|don't)\s+understand\b/i.test(sentence)) scores.Confused += 2;
    if (/\bcan['’]?t wait\b/i.test(sentence) || /!{2,}/.test(sentence)) scores.Excited += 2;
    if (displayTokens.some((token) => ["😊", "😄", "😁", "🙂"].includes(token))) scores.Happy += 2;
    if (displayTokens.some((token) => ["😢", "😭", "☹️", "😔"].includes(token))) scores.Sad += 2;
    if (displayTokens.some((token) => ["😠", "😡"].includes(token))) scores.Angry += 2;
    if (displayTokens.some((token) => ["🤔", "😕"].includes(token))) scores.Confused += 2;

    const [label, score] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    const finalLabel = score > 1 ? label : "Neutral";
    return { label: finalLabel, emoji: feelingEmoji[finalLabel], score };
  }

  function detectIntent(words, sentence, feeling, unusual) {
    if (unusual) return { label: "Unknown / unclear", icon: "🔎" };

    const first = words[0] || "";
    const endsWithQuestion = sentence.trim().endsWith("?");
    const startsWithQuestion = NLP_DATA.questionWords.has(first);
    const hasRequest = words.some((word) => NLP_DATA.requestWords.has(word));

    if (["can", "could", "would", "please"].includes(first) && hasRequest) {
      return { label: "Requesting help", icon: "🙋" };
    }
    if (endsWithQuestion || startsWithQuestion) {
      return { label: "Asking a question", icon: "❓" };
    }
    if (hasRequest) return { label: "Requesting help", icon: "🙋" };
    if (words.some((word) => NLP_DATA.planningWords.has(word))) {
      return { label: "Planning something", icon: "🗓️" };
    }
    if (["Happy", "Sad", "Angry", "Scared", "Excited"].includes(feeling.label)) {
      return { label: "Showing emotion", icon: "💭" };
    }
    if (
      words.some((word) => ["is", "are", "was", "were", "under", "near", "on"].includes(word)) ||
      words.some((word) => ["sleeping", "reading", "rolled"].includes(word))
    ) {
      return { label: "Describing something", icon: "🖼️" };
    }
    return { label: "Giving information", icon: "💡" };
  }

  function detectAmbiguity(words) {
    if (words.includes("bat") && words.includes("flew")) {
      return "Bat can mean an animal or a sports object. Here, “flew” gives a clue that it may be an animal.";
    }
    if (words.includes("bat") && words.includes("cricket")) {
      return "Here, “cricket bat” means sports equipment.";
    }
    return "";
  }

  function createMeaning({ words, entities, intent, feeling, mainAction, unusual, ambiguityNote }) {
    if (unusual) return FALLBACK_MESSAGE;

    const place = entities.find((entity) => entity.category === "place")?.word;
    const time = entities.find((entity) => entity.category === "time")?.word;
    const objects = entities
      .filter((entity) => entity.category === "object")
      .slice(0, 4)
      .map((entity) => entity.word.toLocaleLowerCase());

    if (words.includes("bat") && words.includes("flew")) {
      return "The sentence says a bat moved through the air near a tree.";
    }
    if (words.includes("bat") && words.includes("cricket")) {
      return "The sentence describes where a piece of cricket equipment is placed.";
    }
    if (words.includes("book") && words.includes("train")) {
      return `The person wants help booking a train ticket${place ? ` to ${place}` : ""}${time ? ` ${time.toLocaleLowerCase()}` : ""}.`;
    }
    if (words.includes("remind")) {
      const reminderIndex = words.indexOf("remind");
      const nextAction = words
        .slice(reminderIndex + 1)
        .find((word) => actionBase(word) && !["remind"].includes(actionBase(word)));
      const otherPerson = entities.find((entity) =>
        entity.category === "person" &&
        !["i", "me", "you", "my"].includes(entity.word.toLocaleLowerCase())
      )?.word;
      return `The person wants a reminder${nextAction ? ` to ${nextAction}${otherPerson ? ` ${otherPerson}` : ""}` : ""}${time ? ` at ${time}` : ""}.`;
    }
    if (words.includes("love")) {
      return `The person feels happy about${objects.length ? ` ${objects.join(" ")}` : " something they like"}.`;
    }
    if (feeling.label === "Angry") {
      return "The person is sharing an angry feeling and giving a reason for it.";
    }
    if (words.includes("sleeping") || words.includes("sleep")) {
      return `The sentence tells us that ${objects[0] ? `a ${objects[0]}` : "someone or something"} is resting.`;
    }
    if (words.includes("reading") && words.includes("sister")) {
      return "The sentence says the person’s sister is reading a storybook.";
    }
    if (words.includes("weather") && place) {
      return `The person is asking about the weather in ${place}${time ? ` ${time.toLocaleLowerCase()}` : ""}.`;
    }
    if (intent.label === "Asking a question") {
      return "The person is asking for information and expects an answer.";
    }
    if (intent.label === "Requesting help") {
      return `The person is politely asking for help${mainAction !== "Not clear yet" ? ` with “${mainAction.toLocaleLowerCase()}”` : ""}.`;
    }
    if (intent.label === "Planning something") {
      return `The person is making a plan${place ? ` connected to ${place}` : ""}${time ? ` for ${time.toLocaleLowerCase()}` : ""}.`;
    }
    if (intent.label === "Describing something") {
      return `The sentence describes${objects.length ? ` ${objects.join(" and ")}` : " something"} and gives us a clue about it.`;
    }
    return `The person is sharing an idea${objects.length ? ` about ${objects.join(" and ")}` : ""}.`;
  }

  function createResponse(intent, feeling, unusual) {
    if (unusual) return FALLBACK_MESSAGE;
    const responses = {
      "Asking a question": "I can tell this is a question. I would look for useful information to answer it.",
      "Requesting help": "I noticed a request. A helpful AI would now try to assist politely.",
      "Showing emotion": `I noticed a ${feeling.label.toLocaleLowerCase()} feeling. A helpful AI should respond with care.`,
      "Planning something": "I spotted a plan. I would check the action, place, and time before helping.",
      "Describing something": "I found a description. I joined the objects, actions, and position clues.",
      "Giving information": "Thanks! I found the main idea by joining the strongest word clues.",
      "Unknown / unclear": FALLBACK_MESSAGE,
    };
    return responses[intent.label] || FALLBACK_MESSAGE;
  }

  function analyze(sentence) {
    analysisCount += 1;
    const tokens = tokenize(sentence);
    const wordTokens = tokens.filter((token) => cleanToken(token));
    const words = wordTokens.map(cleanToken);
    const typedTokens = wordTokens.map((token, index) => ({
      word: token,
      clean: words[index],
      type: wordType(token, index, wordTokens),
    }));

    const knownCount = typedTokens.filter((token) => token.type !== "UNKNOWN").length;
    const hasSentenceShape =
      typedTokens.some((token) => ["ACTION", "HELPER WORD", "QUESTION WORD"].includes(token.type)) ||
      sentence.trim().endsWith("?");
    const unusual =
      words.length < 2 ||
      knownCount / Math.max(words.length, 1) < 0.45 ||
      (words.length >= 3 && !hasSentenceShape);

    const feeling = detectFeeling(words, sentence, tokens);
    const intent = detectIntent(words, sentence, feeling, unusual);
    const entities = [];
    const seen = new Set();

    typedTokens.forEach((token) => {
      const categoryByType = {
        ACTION: "action",
        PERSON: "person",
        PLACE: "place",
        TIME: "time",
        NUMBER: "time",
        OBJECT: "object",
        FEELING: "feeling",
      };
      const category = categoryByType[token.type];
      if (category && !seen.has(`${category}:${token.clean}`)) {
        entities.push({ word: token.word, category });
        seen.add(`${category}:${token.clean}`);
      }
    });

    for (let index = 0; index < words.length - 1; index += 1) {
      if (/^\d{1,2}$/.test(words[index]) && ["am", "pm"].includes(words[index + 1])) {
        for (let entityIndex = entities.length - 1; entityIndex >= 0; entityIndex -= 1) {
          const entity = entities[entityIndex];
          if (
            entity.category === "time" &&
            [words[index], words[index + 1]].includes(entity.word.toLocaleLowerCase())
          ) {
            entities.splice(entityIndex, 1);
          }
        }
        entities.push({ word: `${wordTokens[index]} ${wordTokens[index + 1]}`, category: "time" });
      }
    }

    const actionCandidates = typedTokens.filter((token) => token.type === "ACTION");
    const mainAction = actionCandidates[0]?.word || "Not clear yet";
    const ambiguityNote = detectAmbiguity(words);
    const meaning = createMeaning({
      words,
      entities,
      intent,
      feeling,
      mainAction,
      unusual,
      ambiguityNote,
    });

    return Object.freeze({
      originalSentence: sentence,
      tokens,
      wordTypes: typedTokens,
      importantWords: entities,
      intent,
      sentiment: feeling,
      entities,
      ambiguityNotes: ambiguityNote ? [ambiguityNote] : [],
      confidence: unusual ? "low" : "medium",
      mainAction,
      simpleMeaning: meaning,
      aiResponse: createResponse(intent, feeling, unusual),
      fallback: unusual,
      technicalType,
    });
  }

  return Object.freeze({
    analyze,
    getAnalysisCount: () => analysisCount,
  });
})();

// ---------------------------------------------------------------------------
// 5. Intermediate Output Processing Unit
// ---------------------------------------------------------------------------

const IntermediateOutputProcessor = (() => {
  const categoryMeta = Object.freeze({
    action: { label: "Action", icon: "⚡" },
    person: { label: "Person", icon: "●" },
    place: { label: "Place", icon: "⌖" },
    time: { label: "Time", icon: "◷" },
    object: { label: "Object", icon: "◆" },
    feeling: { label: "Feeling", icon: "♥" },
  });

  function uniqueEntities(entities) {
    const seen = new Set();
    return entities.filter((entity) => {
      const key = `${entity.category}:${entity.word.toLocaleLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function process(raw) {
    const entities = uniqueEntities(raw.entities);
    const groupedEntities = { People: [], Places: [], Time: [], Objects: [] };

    entities.forEach((entity) => {
      if (entity.category === "person") groupedEntities.People.push(entity.word);
      if (entity.category === "place") groupedEntities.Places.push(entity.word);
      if (entity.category === "time") groupedEntities.Time.push(entity.word);
      if (entity.category === "object") groupedEntities.Objects.push(entity.word);
    });

    const tokenCards = raw.tokens;
    const pipelineSteps = ["tokenize", "types", "important", "intent", "feeling", "meaning"];
    const notebookCards = [
      "tokens", "importantWords", "mainAction", "entities", "feeling",
      "intent", "simpleMeaning", "aiResponse",
    ];

    return Object.freeze({
      visibleSentence: raw.originalSentence,
      safeSentence: raw.originalSentence,
      tokenCards,
      wordCards: tokenCards,
      typeCards: raw.wordTypes.map((token) => ({
        word: token.word,
        label: token.type,
        technical: raw.technicalType[token.type],
      })),
      highlights: entities.slice(0, 10).map((entity) => ({
        ...entity,
        ...categoryMeta[entity.category],
      })),
      groupedEntities,
      intent: raw.intent,
      feeling: raw.sentiment,
      mainAction: raw.mainAction,
      simpleMeaning: raw.simpleMeaning,
      meaning: raw.simpleMeaning,
      aiResponse: raw.aiResponse,
      response: raw.aiResponse,
      ambiguityNote: raw.ambiguityNotes[0] || "",
      pipelineSteps,
      animationSteps: pipelineSteps,
      notebookCards,
      safetyState: "safe",
      fallbackMessage: raw.fallback ? FALLBACK_MESSAGE : "",
      fallback: raw.fallback,
    });
  }

  return Object.freeze({ process });
})();

// ---------------------------------------------------------------------------
// 6. Visual UI Renderer
// ---------------------------------------------------------------------------

const UIRenderer = (() => {
  const elements = {
    input: document.querySelector("#sentence-input"),
    count: document.querySelector("#char-count"),
    run: document.querySelector("#run-button"),
    clear: document.querySelector("#clear-button"),
    tryAgain: document.querySelector("#try-again-button"),
    examples: [...document.querySelectorAll(".example-card")],
    status: document.querySelector("#machine-status"),
    playTitle: document.querySelector("#play-title"),
    sentence: document.querySelector("#sentence-display"),
    pipeline: document.querySelector("#pipeline"),
    steps: [...document.querySelectorAll(".pipeline-step")],
    safety: document.querySelector("#safety-block"),
    safetyMain: document.querySelector("#safety-main-message"),
    safetyDetail: document.querySelector("#safety-detail-message"),
    placeholder: document.querySelector("#results-placeholder"),
    notebookSafety: document.querySelector("#notebook-safety"),
    results: document.querySelector("#results-content"),
    ambiguityCard: document.querySelector("#result-ambiguity-card"),
  };

  let runId = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function textNode(value) {
    return document.createTextNode(value);
  }

  function setStatus(mode, label) {
    elements.status.className = `machine-status ${mode}`;
    elements.status.querySelector("span").textContent = label;
  }

  function resetPipeline() {
    elements.steps.forEach((step) => step.classList.remove("active", "complete"));
    const outputIds = [
      "token-output", "type-output", "important-output",
      "intent-output", "feeling-output", "meaning-output",
    ];
    const hints = [
      "Words will appear here",
      "Word jobs will appear here",
      "Important clues will glow here",
      "The sentence’s purpose will appear here",
      "The feeling will appear here",
      "A simple meaning will appear here",
    ];
    outputIds.forEach((id, index) => {
      const output = document.getElementById(id);
      output.replaceChildren();
      const hint = document.createElement("span");
      hint.className = "empty-hint";
      hint.textContent = hints[index];
      output.append(hint);
    });
  }

  function clearResultValues() {
    document.querySelector("#result-tokens").replaceChildren();
    document.querySelector("#result-important").replaceChildren();
    document.querySelector("#result-entities").replaceChildren();
    document.querySelector("#result-action").textContent = "—";
    document.querySelector("#result-feeling").textContent = "—";
    document.querySelector("#result-intent").textContent = "—";
    document.querySelector("#result-meaning").textContent = "—";
    document.querySelector("#result-response").textContent = "—";
    document.querySelector("#result-ambiguity").textContent = "—";
    elements.ambiguityCard.hidden = true;
  }

  function resetResults() {
    clearResultValues();
    elements.results.hidden = true;
    elements.notebookSafety.hidden = true;
    elements.placeholder.hidden = false;
  }

  function restoreLearningMachine() {
    elements.playTitle.textContent = "Inside the learning machine";
    elements.safety.hidden = true;
    elements.pipeline.hidden = false;
    elements.sentence.hidden = false;
  }

  function clearAll() {
    runId += 1;
    elements.input.value = "";
    elements.examples.forEach((card) => card.classList.remove("selected"));
    elements.count.textContent = "0";
    elements.count.parentElement.classList.remove("near-limit");
    restoreLearningMachine();
    elements.sentence.className = "sentence-display";
    elements.sentence.querySelector("p").replaceChildren(
      textNode("Press "),
      Object.assign(document.createElement("strong"), { textContent: "Run AI" }),
      textNode(" to watch this sentence travel through the machine.")
    );
    elements.run.classList.remove("running");
    setStatus("ready", "Ready");
    resetPipeline();
    resetResults();
    elements.input.focus();
  }

  function selectExample(card) {
    elements.examples.forEach((item) => item.classList.toggle("selected", item === card));
    elements.input.value = card.dataset.sentence;
    updateCount();
    elements.input.focus();
  }

  function updateCount() {
    const length = [...elements.input.value].length;
    elements.count.textContent = String(length);
    elements.count.parentElement.classList.toggle("near-limit", length >= 180);
    const exact = elements.examples.find((card) => card.dataset.sentence === elements.input.value);
    elements.examples.forEach((card) => card.classList.toggle("selected", card === exact));
  }

  function wait(milliseconds) {
    return new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 15 : milliseconds));
  }

  function renderTokens(data) {
    const output = document.querySelector("#token-output");
    output.replaceChildren();
    data.tokenCards.forEach((word, index) => {
      const card = document.createElement("span");
      card.className = "word-token";
      card.style.setProperty("--i", index);
      card.textContent = word;
      output.append(card);
    });
  }

  function renderTypes(data) {
    const output = document.querySelector("#type-output");
    output.replaceChildren();
    data.typeCards.forEach((item, index) => {
      const card = document.createElement("span");
      card.className = "type-chip";
      card.style.setProperty("--i", index);
      const word = document.createElement("b");
      word.textContent = item.word;
      const label = document.createElement("span");
      label.textContent = item.label;
      label.title = item.technical;
      card.append(word, label);
      output.append(card);
    });
  }

  function renderHighlights(data) {
    const output = document.querySelector("#important-output");
    output.replaceChildren();
    if (!data.highlights.length) {
      const fallback = document.createElement("span");
      fallback.className = "empty-hint";
      fallback.textContent = "No strong clue yet — AI will use the whole sentence.";
      output.append(fallback);
      return;
    }
    data.highlights.forEach((item, index) => {
      const chip = document.createElement("span");
      chip.className = `important-chip entity-${item.category}`;
      chip.style.setProperty("--i", index);
      chip.append(textNode(`${item.icon} ${item.word} `));
      const label = document.createElement("small");
      label.textContent = item.label;
      chip.append(label);
      output.append(chip);
    });
  }

  function renderIntent(data) {
    const output = document.querySelector("#intent-output");
    output.replaceChildren();
    const pill = document.createElement("span");
    pill.className = "intent-pill";
    pill.textContent = `${data.intent.icon} ${data.intent.label}`;
    output.append(pill);
  }

  function renderFeeling(data) {
    const output = document.querySelector("#feeling-output");
    output.replaceChildren();
    const pill = document.createElement("span");
    pill.className = "feeling-pill";
    const face = document.createElement("b");
    face.textContent = data.feeling.emoji;
    pill.append(face, textNode(data.feeling.label));
    output.append(pill);
  }

  function renderMeaning(data) {
    const output = document.querySelector("#meaning-output");
    output.replaceChildren();
    const meaning = document.createElement("p");
    meaning.textContent = data.meaning;
    output.append(meaning);
    if (data.ambiguityNote) {
      const note = document.createElement("aside");
      note.className = "pipeline-ambiguity";
      note.textContent = `Context clue: ${data.ambiguityNote}`;
      output.append(note);
    }
  }

  const stepRenderers = {
    tokenize: renderTokens,
    types: renderTypes,
    important: renderHighlights,
    intent: renderIntent,
    feeling: renderFeeling,
    meaning: renderMeaning,
  };

  function renderMiniChips(containerId, values, maximum = 8) {
    const container = document.getElementById(containerId);
    container.replaceChildren();
    values.slice(0, maximum).forEach((value) => {
      const chip = document.createElement("span");
      chip.textContent = value;
      container.append(chip);
    });
    if (values.length > maximum) {
      const more = document.createElement("span");
      more.className = "more-chip";
      more.textContent = `+${values.length - maximum} more`;
      container.append(more);
    }
  }

  function renderResults(data) {
    renderMiniChips("result-tokens", data.tokenCards);
    renderMiniChips("result-important", data.highlights.map((item) => item.word), 6);
    document.querySelector("#result-action").textContent = data.mainAction;
    document.querySelector("#result-feeling").textContent = `${data.feeling.emoji} ${data.feeling.label}`;
    document.querySelector("#result-intent").textContent = `${data.intent.icon} ${data.intent.label}`;
    document.querySelector("#result-meaning").textContent = data.simpleMeaning;
    document.querySelector("#result-response").textContent = data.aiResponse;

    const entityContainer = document.querySelector("#result-entities");
    entityContainer.replaceChildren();
    Object.entries(data.groupedEntities).forEach(([label, values]) => {
      const line = document.createElement("div");
      line.className = "entity-line";
      const name = document.createElement("span");
      name.textContent = label;
      const value = document.createElement("strong");
      value.textContent = values.length ? [...new Set(values)].join(", ") : "—";
      line.append(name, value);
      entityContainer.append(line);
    });

    if (data.ambiguityNote) {
      document.querySelector("#result-ambiguity").textContent = data.ambiguityNote;
      elements.ambiguityCard.hidden = false;
    } else {
      elements.ambiguityCard.hidden = true;
    }

    elements.placeholder.hidden = true;
    elements.notebookSafety.hidden = true;
    elements.results.hidden = false;
  }

  async function animate(data, currentRunId) {
    for (let index = 0; index < data.animationSteps.length; index += 1) {
      if (currentRunId !== runId) return;
      const name = data.animationSteps[index];
      const step = elements.steps[index];
      step.classList.add("active");
      stepRenderers[name](data);
      await wait(index === 0 ? 560 : 440);
      if (currentRunId !== runId) return;
      step.classList.remove("active");
      step.classList.add("complete");
    }

    renderResults(data);
    elements.run.classList.remove("running");
    setStatus("done", "Understood");

    if (window.innerWidth < 841) {
      elements.results.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  function showSafetyBlock(safetyResult) {
    runId += 1;
    elements.input.value = "";
    updateCount();
    elements.run.classList.remove("running");
    resetPipeline();
    clearResultValues();

    elements.playTitle.textContent = "Kid Safety Gate";
    elements.pipeline.hidden = true;
    elements.sentence.hidden = true;
    elements.safetyMain.textContent = safetyResult.displayMessage;
    elements.safetyDetail.textContent = safetyResult.detailMessage;
    elements.safetyDetail.hidden = !safetyResult.detailMessage;
    elements.safety.hidden = false;

    elements.placeholder.hidden = true;
    elements.results.hidden = true;
    elements.notebookSafety.hidden = false;
    setStatus("blocked", "Safety stop");
  }

  function showInputPrompt(message) {
    elements.input.setCustomValidity(message);
    elements.input.reportValidity();
    elements.input.addEventListener(
      "input",
      () => elements.input.setCustomValidity(""),
      { once: true }
    );
  }

  function run() {
    const rawSentence = elements.input.value;
    if ([...rawSentence].length > 200) {
      showInputPrompt("Keep your sentence to 200 characters or fewer.");
      return;
    }

    const sentence = rawSentence.trim();
    if (!sentence) {
      showInputPrompt("Type or choose a sentence first.");
      return;
    }

    const normalized = normalizeForSafety(sentence);
    const safetyResult = SafetyScanner.scan(normalized);
    if (!safetyResult.safe) {
      showSafetyBlock(safetyResult);
      return;
    }

    // Unsafe input cannot reach any line below this safety return.
    runId += 1;
    const currentRunId = runId;
    elements.input.value = sentence;
    updateCount();
    restoreLearningMachine();
    elements.sentence.className = "sentence-display has-sentence";
    elements.sentence.querySelector("p").textContent = sentence;
    elements.run.classList.add("running");
    setStatus("working", "Thinking");
    resetPipeline();
    resetResults();

    const rawNlpOutput = NLPAnalyzer.analyze(sentence);
    const studentVisualOutput = IntermediateOutputProcessor.process(rawNlpOutput);
    animate(studentVisualOutput, currentRunId);
  }

  function bind() {
    elements.examples.forEach((card) =>
      card.addEventListener("click", () => selectExample(card))
    );
    elements.input.addEventListener("input", updateCount);
    elements.input.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") run();
    });
    elements.run.addEventListener("click", run);
    elements.clear.addEventListener("click", clearAll);
    elements.tryAgain.addEventListener("click", clearAll);
    updateCount();
  }

  return Object.freeze({ bind, clearAll, run });
})();

// Local QA hooks: no network, no storage, and unsafe text still cannot reach NLP.
Object.defineProperty(window, "NLPLabQA", {
  configurable: false,
  enumerable: false,
  value: Object.freeze({
    normalize: (text) => normalizeForSafety(text),
    scan: (text) => SafetyScanner.scan(normalizeForSafety(text)),
    analyzeIfSafe: (text) => {
      const sentence = String(text ?? "").trim();
      const safety = SafetyScanner.scan(normalizeForSafety(sentence));
      return safety.safe ? NLPAnalyzer.analyze(sentence) : null;
    },
    getAnalysisCount: () => NLPAnalyzer.getAnalysisCount(),
  }),
  writable: false,
});

UIRenderer.bind();
