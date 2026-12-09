/**
 * Enhanced Local Multilingual Intent Engine for AURA 2.0.
 * Supports natural English, Hinglish (Romanized Hindi), and Devanagari Hindi
 * with zero external APIs: Unicode normalization, wake-word stripping,
 * phrase containment, synonym groups, and fuzzy matching.
 */

export const AURA_INTENTS = {
  // Excavator movement
  RAISE_BOOM: 'RAISE_BOOM',
  LOWER_BOOM: 'LOWER_BOOM',
  EXTEND_DIPPER: 'EXTEND_DIPPER',
  RETRACT_DIPPER: 'RETRACT_DIPPER',
  SWING_LEFT: 'SWING_LEFT',
  SWING_RIGHT: 'SWING_RIGHT',
  OPEN_BUCKET: 'OPEN_BUCKET',
  CLOSE_BUCKET: 'CLOSE_BUCKET',
  SOUND_HORN: 'SOUND_HORN',

  // Automated digging & loading operations
  START_DIGGING: 'START_DIGGING',
  COLLECT_SOIL: 'COLLECT_SOIL',
  UNLOAD_SOIL: 'UNLOAD_SOIL',
  FILL_TRUCK: 'FILL_TRUCK',
  AUTO_PILOT: 'AUTO_PILOT',

  // Mission management
  START_GAME: 'START_GAME',
  START_MISSION: 'START_MISSION',
  NEXT_MISSION: 'NEXT_MISSION',
  PAUSE_GAME: 'PAUSE_GAME',
  RESUME_GAME: 'RESUME_GAME',
  RESTART_MISSION: 'RESTART_MISSION',
  STOP_OPERATION: 'STOP_OPERATION',

  // AURA interaction
  GREET_AURA: 'GREET_AURA',
  CHECK_PRESENCE: 'CHECK_PRESENCE',
  HELP_COMMANDS: 'HELP_COMMANDS',
  STATUS_REPORT: 'STATUS_REPORT',
  SOIL_COUNT: 'SOIL_COUNT',
  STOP_LISTENING: 'STOP_LISTENING',
};

const WAKE_PHRASES = [
  'hey aura',
  'hi aura',
  'hello aura',
  'ok aura',
  'okay aura',
  'arey aura',
  'are aura',
  'suno aura',
  'oy aura',
  'oye aura',
  'aura ji',
  'aura bhai',
  'aura please',
  'aura',
  'ora',
  'laura',
  'हे ओरा',
  'हेलो ओरा',
  'अरे ओरा',
  'सुनो ओरा',
  'ओरा',
  'ऑरा',
];

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'please', 'can', 'you', 'could', 'would', 'for', 'me', 'now',
  'just', 'to', 'some', 'my', 'have', 'we', 'is', 'it', 'of', 'bro', 'bhai', 'yaar',
  'zara', 'jara', 'thoda', 'thodi', 'ek', 'baar', 'kar', 'karo', 'kardo', 'karna',
  'do', 'de', 'dena', 'na', 'ji', 'please', 'जरा', 'थोड़ा', 'भाई', 'यार', 'जी',
]);

const INTENT_DEFINITIONS = [
  // Horn
  {
    intent: AURA_INTENTS.SOUND_HORN,
    label: 'Blow Horn',
    aliases: [
      'horn', 'honk', 'honk horn', 'blow horn', 'blow the horn', 'sound horn',
      'beep', 'beep beep', 'peep peep', 'po po', 'pom pom', 'honk honk',
      'horn bajao', 'horn baja', 'horn baja do', 'horn maro', 'horn maar',
      'bhopu bajao', 'awaaz karo', 'jcb horn',
      'हॉर्न', 'हॉर्न बजाओ', 'हॉर्न बजा दो', 'हॉर्न मारो', 'पीप पीप',
    ],
    keywords: [['horn', 'honk', 'beep', 'peep', 'bhopu', 'हॉर्न', 'पीप']],
  },

  // Full Autonomous Autopilot
  {
    intent: AURA_INTENTS.AUTO_PILOT,
    label: 'Auto Pilot',
    aliases: [
      'auto mode', 'autopilot', 'auto pilot', 'automate', 'auto dig', 'auto play',
      'do it automatically', 'finish mission', 'complete mission', 'keep digging',
      'fill everything', 'run auto', 'start auto',
      'khud karo', 'khud kar lo', 'apne aap karo', 'automatic karo', 'auto chalao',
      'auto chalu karo', 'pura bhar do', 'sab bhar do', 'mission pura karo',
      'khud se karo', 'poora bhar do', 'sab kuch bhar do',
      'खुद करो', 'अपने आप करो', 'ऑटो मोड', 'ऑटो चलाओ', 'पूरा भर दो', 'सब भर दो',
    ],
    keywords: [
      ['auto', 'autopilot', 'automate', 'automatic', 'khud', 'apne', 'ऑटो', 'खुद'],
    ],
  },

  // Guided Dig + Unload Cycle (Fill Truck)
  {
    intent: AURA_INTENTS.FILL_TRUCK,
    label: 'Fill Dumper',
    aliases: [
      'fill the truck', 'fill truck', 'load the truck', 'load truck', 'fill dumper',
      'load dump truck', 'load dumper', 'deliver soil', 'do one load',
      'truck bharo', 'truck bhar do', 'dumper bharo', 'dumper bhar do',
      'gadi bharo', 'gaadi bharo', 'ek load daalo', 'khod ke daal do',
      'mitti bhar ke daal do', 'mitti truck me daalo', 'truck mein mitti daalo',
      'dumper mein mitti daalo', 'bhar do truck',
      'ट्रक भरो', 'ट्रक भर दो', 'डंपर भरो', 'डंपर भर दो', 'गाड़ी भरो', 'ट्रक में मिट्टी डालो',
    ],
    keywords: [
      ['fill', 'load', 'bharo', 'bhar', 'bhro', 'भरो', 'भर'],
      ['truck', 'dumper', 'gadi', 'gaadi', 'ट्रक', 'डंपर', 'गाड़ी'],
    ],
  },

  // Digging / Scooping (Auto dig 100% bucket)
  {
    intent: AURA_INTENTS.START_DIGGING,
    label: 'Auto Dig Soil',
    aliases: [
      'start digging', 'dig', 'dig it', 'dig here', 'activate digging', 'begin digging',
      'dig soil', 'dig dirt', 'excavate', 'digging', 'scoop it', 'scoop soil',
      'khodo', 'khod', 'khod do', 'khodo na', 'khudai karo', 'khudai shuru karo',
      'khodna shuru karo', 'mitti khodo', 'mitti khod do', 'mitti uthao', 'mitti utha lo',
      'mitti nikalo', 'mitti bharo', 'bucket bharo', 'balti bharo', 'digging karo',
      'gaddha khodo', 'zameen khodo', 'jamin khodo',
      'खोदो', 'खोद दो', 'खुदाई करो', 'खुदाई शुरू करो', 'मिट्टी खोदो', 'मिट्टी उठाओ', 'मिट्टी निकालो', 'मिट्टी भरो',
    ],
    keywords: [
      ['dig', 'digging', 'excavate', 'khodo', 'khod', 'khudai', 'khodna', 'खोदो', 'खोद', 'खुदाई'],
    ],
  },
  {
    intent: AURA_INTENTS.COLLECT_SOIL,
    label: 'Collect Soil',
    aliases: [
      'collect soil', 'grab some dirt', 'scoop soil', 'scoop dirt', 'collect dirt',
      'pick up soil', 'get soil', 'collect material', 'scoop bucket',
      'mitti lo', 'mitti le lo', 'mitti pakdo', 'mitti jama karo',
      'मिट्टी लो', 'मिट्टी ले लो', 'मिट्टी पकड़ो',
    ],
    keywords: [
      ['collect', 'scoop', 'grab', 'pick', 'uthao', 'utha', 'nikalo', 'bharo', 'उठाओ', 'निकालो', 'भरो'],
      ['soil', 'dirt', 'material', 'mitti', 'miti', 'bucket', 'मिट्टी', 'बाल्टी'],
    ],
  },

  // Unload Soil (Auto swing over dumper & dump)
  {
    intent: AURA_INTENTS.UNLOAD_SOIL,
    label: 'Auto Unload Soil',
    aliases: [
      'unload soil', 'unload', 'unload it', 'empty the bucket', 'empty bucket',
      'unload the soil', 'dump soil', 'dump dirt', 'dump it', 'drop soil', 'unload material',
      'mitti daal do', 'mitti daalo', 'daal do', 'dal do', 'daalo', 'khali karo',
      'bucket khali karo', 'balti khali karo', 'truck mein daalo', 'dumper mein daalo',
      'truck me daal do', 'dumper me daal do', 'unload karo', 'gira do', 'palat do',
      'मिट्टी डाल दो', 'मिट्टी डालो', 'डाल दो', 'खाली करो', 'गिरा दो', 'पलट दो', 'ट्रक में डालो',
    ],
    keywords: [
      ['unload', 'empty', 'dump', 'drop', 'khali', 'daal', 'dal', 'daalo', 'gira', 'palat', 'डाल', 'डालो', 'खाली', 'गिरा'],
    ],
  },

  // Excavator movement
  {
    intent: AURA_INTENTS.RAISE_BOOM,
    label: 'Raise Boom',
    aliases: [
      'raise arm', 'lift the arm', 'lift arm', 'move arm up', 'move the boom up',
      'raise boom', 'lift boom', 'boom up', 'arm up', 'raise the arm', 'move boom up',
      'go up', 'move up', 'lift up',
      'upar karo', 'upar uthao', 'upar le jao', 'boom upar', 'boom upar karo',
      'haath upar', 'upar', 'oopar', 'oopar karo', 'uthao',
      'ऊपर', 'ऊपर करो', 'ऊपर उठाओ', 'बूम ऊपर', 'हाथ ऊपर',
    ],
    keywords: [
      ['raise', 'lift', 'up', 'higher', 'upar', 'oopar', 'uthao', 'ऊपर', 'उठाओ'],
      ['arm', 'boom', 'bucket', 'haath', 'बूम', 'हाथ'],
    ],
    singleKeywords: ['upar', 'oopar', 'ऊपर'],
  },
  {
    intent: AURA_INTENTS.LOWER_BOOM,
    label: 'Lower Boom',
    aliases: [
      'lower arm', 'bring arm down', 'move arm down', 'lower the arm', 'lower boom',
      'bring boom down', 'move boom down', 'boom down', 'arm down', 'drop arm', 'go down',
      'neeche karo', 'niche karo', 'neeche lao', 'niche lao', 'boom neeche',
      'boom niche', 'haath neeche', 'neeche', 'niche', 'neeche le jao',
      'नीचे', 'नीचे करो', 'नीचे लाओ', 'बूम नीचे', 'हाथ नीचे',
    ],
    keywords: [
      ['lower', 'down', 'bring', 'drop', 'neeche', 'niche', 'नीचे'],
      ['arm', 'boom', 'bucket', 'haath', 'बूम', 'हाथ'],
    ],
    singleKeywords: ['neeche', 'niche', 'नीचे'],
  },
  {
    intent: AURA_INTENTS.EXTEND_DIPPER,
    label: 'Extend Dipper',
    aliases: [
      'extend arm', 'reach forward', 'extend dipper', 'reach out', 'stretch arm',
      'push arm forward', 'dipper out', 'extend the arm', 'forward',
      'aage karo', 'aage badhao', 'aage le jao', 'lamba karo', 'bahar nikalo', 'aage',
      'आगे', 'आगे करो', 'आगे बढ़ाओ', 'लंबा करो',
    ],
    keywords: [
      ['extend', 'reach', 'stretch', 'forward', 'aage', 'age', 'lamba', 'आगे'],
      ['arm', 'dipper', 'badhao', 'karo', 'बढ़ाओ'],
    ],
    singleKeywords: ['aage', 'आगे'],
  },
  {
    intent: AURA_INTENTS.RETRACT_DIPPER,
    label: 'Retract Dipper',
    aliases: [
      'retract arm', 'pull arm back', 'pull back', 'retract dipper', 'bring arm back',
      'dipper in', 'retract the arm', 'pull in',
      'peeche karo', 'piche karo', 'peeche lao', 'piche lao', 'andar lao', 'wapas lao', 'peeche',
      'पीछे', 'पीछे करो', 'पीछे लाओ', 'अंदर लाओ',
    ],
    keywords: [
      ['retract', 'pull', 'back', 'peeche', 'piche', 'andar', 'पीछे', 'अंदर'],
      ['arm', 'dipper', 'lao', 'karo', 'लाओ'],
    ],
    singleKeywords: ['peeche', 'piche', 'पीछे'],
  },
  {
    intent: AURA_INTENTS.SWING_LEFT,
    label: 'Swing Left',
    aliases: [
      'swing left', 'turn left', 'rotate left', 'go left', 'move left', 'left',
      'face soil', 'swing to dig zone', 'go to pit',
      'baaye', 'baye', 'baaye ghumo', 'baaye jao', 'baaye karo', 'left jao',
      'left ghumo', 'left karo', 'mitti ki taraf', 'pit ki taraf',
      'बायें', 'बाएं', 'बाएं घूमो', 'बाएं जाओ', 'लेफ्ट', 'लेफ्ट जाओ',
    ],
    keywords: [['left', 'baaye', 'baye', 'bayen', 'बायें', 'बाएं', 'लेफ्ट']],
  },
  {
    intent: AURA_INTENTS.SWING_RIGHT,
    label: 'Swing Right',
    aliases: [
      'swing right', 'turn right', 'rotate right', 'go right', 'move right', 'right',
      'face truck', 'swing to dump truck', 'go to truck', 'go to dumper',
      'daaye', 'daye', 'daaye ghumo', 'daaye jao', 'daaye karo', 'right jao',
      'right ghumo', 'right karo', 'truck ki taraf', 'dumper ki taraf',
      'दायें', 'दाएं', 'दाएं घूमो', 'दाएं जाओ', 'राइट', 'राइट जाओ',
    ],
    keywords: [['right', 'daaye', 'daye', 'dayen', 'दायें', 'दाएं', 'राइट']],
  },
  {
    intent: AURA_INTENTS.OPEN_BUCKET,
    label: 'Open Bucket',
    aliases: [
      'open bucket', 'release bucket', 'open the bucket', 'open claw', 'release claw',
      'open scoop', 'release', 'let go',
      'kholo', 'khol do', 'bucket kholo', 'bucket khol do', 'chhodo', 'chhod do', 'chodo',
      'खोलो', 'खोल दो', 'छोड़ो', 'छोड़ दो',
    ],
    keywords: [
      ['open', 'release', 'kholo', 'khol', 'chhodo', 'chhod', 'chodo', 'खोलो', 'खोल', 'छोड़ो'],
    ],
  },
  {
    intent: AURA_INTENTS.CLOSE_BUCKET,
    label: 'Close Bucket',
    aliases: [
      'close bucket', 'grab the soil', 'grab soil', 'close the bucket', 'close claw',
      'pinch bucket', 'close scoop', 'grab', 'pinch',
      'band karo', 'band kar do', 'bucket band karo', 'pakdo', 'pakad lo', 'dabao',
      'बंद करो', 'पकड़ो', 'पकड़ लो',
    ],
    keywords: [
      ['close', 'grab', 'pinch', 'shut', 'band', 'pakdo', 'pakad', 'बंद', 'पकड़ो'],
    ],
  },

  // Mission management
  {
    intent: AURA_INTENTS.STOP_OPERATION,
    label: 'Stop Operation',
    aliases: [
      'stop operation', 'stop', 'halt', 'cancel operation', 'abort', 'stop auto', 'cancel',
      'ruko', 'ruk jao', 'ruk ja', 'bas karo', 'bas', 'band karo auto', 'stop karo', 'thambo',
      'रुको', 'रुक जाओ', 'बस', 'बस करो', 'बंद करो',
    ],
    keywords: [['stop', 'halt', 'abort', 'cancel', 'ruko', 'ruk', 'bas', 'रुको', 'रुक', 'बस']],
  },
  {
    intent: AURA_INTENTS.PAUSE_GAME,
    label: 'Pause Game',
    aliases: [
      'pause game', 'pause', 'pause mission', 'hold on', 'freeze',
      'game roko', 'pause karo', 'rok do',
      'पॉज', 'गेम रोको', 'रोक दो',
    ],
    keywords: [['pause', 'freeze', 'roko', 'पॉज', 'रोको']],
  },
  {
    intent: AURA_INTENTS.RESUME_GAME,
    label: 'Resume Game',
    aliases: [
      'resume game', 'resume', 'continue game', 'unpause', 'resume mission',
      'chalu karo', 'wapas chalu karo', 'aage badho', 'continue karo',
      'चालू करो', 'फिर से चालू करो',
    ],
    keywords: [['resume', 'continue', 'unpause', 'chalu', 'चालू']],
  },
  {
    intent: AURA_INTENTS.START_MISSION,
    label: 'Start Mission',
    aliases: [
      'start mission', 'begin mission', 'activate mission', 'start game', 'play game',
      'shuru karo', 'mission shuru karo', 'game shuru karo', 'start karo',
      'शुरू करो', 'मिशन शुरू करो', 'गेम शुरू करो',
    ],
    keywords: [['start', 'begin', 'shuru', 'शुरू'], ['mission', 'game', 'मिशन', 'गेम']],
  },
  {
    intent: AURA_INTENTS.NEXT_MISSION,
    label: 'Next Mission',
    aliases: [
      'next mission', 'start next mission', 'load next mission', 'switch mission',
      'agla mission', 'next level', 'agla level', 'अगला मिशन',
    ],
    keywords: [['next', 'agla', 'अगला'], ['mission', 'level', 'stage', 'मिशन']],
  },
  {
    intent: AURA_INTENTS.RESTART_MISSION,
    label: 'Restart Mission',
    aliases: [
      'restart mission', 'reset mission', 'restart game', 'replay mission', 'try again',
      'phir se', 'dobara shuru karo', 'restart karo', 'reset karo',
      'फिर से', 'दोबारा', 'रीस्टार्ट',
    ],
    keywords: [['restart', 'reset', 'replay', 'dobara', 'phir', 'दोबारा', 'रीस्टार्ट']],
  },

  // AURA interaction
  {
    intent: AURA_INTENTS.CHECK_PRESENCE,
    label: 'Check Presence',
    aliases: [
      'are you there', 'aura are you there', 'you there', 'wake up',
      'sun rahi ho', 'kahan ho', 'utho', 'जाग जाओ', 'सुन रही हो',
    ],
    keywords: [['there', 'awake', 'listening', 'sun']],
  },
  {
    intent: AURA_INTENTS.HELP_COMMANDS,
    label: 'Help / Command Guide',
    aliases: [
      'what can you do', 'help me', 'help', 'show commands', 'list commands',
      'command guide', 'madad karo', 'kya kar sakti ho', 'मदद', 'कमांड दिखाओ',
    ],
    keywords: [['help', 'commands', 'madad', 'मदद']],
  },
  {
    intent: AURA_INTENTS.STATUS_REPORT,
    label: 'Status Report',
    aliases: [
      'status report', 'mission status', 'what is our status', 'progress report',
      'how are we doing', 'score', 'status',
      'kitna hua', 'haal batao', 'score batao', 'kitna score hai', 'progress batao',
      'कितना हुआ', 'स्टेटस', 'स्कोर बताओ',
    ],
    keywords: [['status', 'progress', 'report', 'score', 'kitna', 'स्टेटस', 'स्कोर', 'कितना']],
  },
  {
    intent: AURA_INTENTS.SOIL_COUNT,
    label: 'Soil Quantity',
    aliases: [
      'how much soil collected', 'how much soil', 'how much dirt', 'soil count',
      'bucket status', 'kitni mitti hai', 'kitni mitti bhari', 'कितनी मिट्टी',
    ],
    keywords: [
      ['much', 'count', 'quantity', 'kitni', 'कितनी'],
      ['soil', 'dirt', 'material', 'mitti', 'मिट्टी'],
    ],
  },
  {
    intent: AURA_INTENTS.STOP_LISTENING,
    label: 'Stop Listening',
    aliases: [
      'stop listening', 'turn off mic', 'turn off microphone', 'disable voice', 'mute mic',
      'mic band karo', 'chup raho', 'माइक बंद करो',
    ],
    keywords: [
      ['stop', 'off', 'disable', 'mute', 'band', 'बंद'],
      ['listening', 'mic', 'microphone', 'voice', 'माइक'],
    ],
  },
];

export function normalizeText(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return { cleaned: '', strippedWake: '', hasWakeWord: false, tokens: [] };
  }

  // Keep Latin letters, digits, whitespace, and Devanagari Unicode letters/marks
  const cleaned = rawText
    .toLowerCase()
    .replace(/['’]s\b/g, ' is')
    .replace(/['’]re\b/g, ' are')
    .replace(/['’]m\b/g, ' am')
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let hasWakeWord = false;
  let strippedWake = cleaned;

  for (const wake of WAKE_PHRASES) {
    if (strippedWake === wake) {
      hasWakeWord = true;
      strippedWake = '';
      break;
    }
    if (strippedWake.startsWith(`${wake} `)) {
      hasWakeWord = true;
      strippedWake = strippedWake.slice(wake.length).trim();
      break;
    }
    if (strippedWake.endsWith(` ${wake}`)) {
      hasWakeWord = true;
      strippedWake = strippedWake.slice(0, -(wake.length + 1)).trim();
      break;
    }
  }

  const allTokens = strippedWake.split(' ').filter(Boolean);
  const tokens = allTokens.filter((t) => !STOP_WORDS.has(t));

  return {
    cleaned,
    strippedWake,
    hasWakeWord,
    tokens: tokens.length > 0 ? tokens : allTokens,
  };
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function similarity(a, b) {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

function scoreDefinition(def, strippedWake, tokens) {
  let best = 0;
  const padded = ` ${strippedWake} `;

  // 1. Exact, substring phrase, or fuzzy alias match
  for (const alias of def.aliases) {
    if (strippedWake === alias) {
      return 1.0;
    }
    if (alias.length >= 4 && padded.includes(` ${alias} `)) {
      best = Math.max(best, alias.includes(' ') ? 0.96 : 0.91);
    }
    const sim = similarity(strippedWake, alias);
    if (sim >= 0.78) {
      best = Math.max(best, sim);
    }
  }

  // 2. Single-keyword shortcuts (e.g. "upar", "neeche", "aage", "peeche")
  if (def.singleKeywords && tokens.length > 0) {
    for (const sk of def.singleKeywords) {
      if (tokens.some((tok) => tok === sk || (tok.length >= 4 && similarity(tok, sk) >= 0.82))) {
        best = Math.max(best, 0.87);
      }
    }
  }

  // 3. Keyword group matching (requires at least one token from each group)
  if (def.keywords && tokens.length > 0) {
    let matchedGroups = 0;
    for (const group of def.keywords) {
      const groupHit = group.some((kw) =>
        tokens.some(
          (tok) =>
            tok === kw ||
            (kw.length >= 4 && tok.includes(kw)) ||
            (tok.length >= 4 && similarity(tok, kw) >= 0.82)
        )
      );
      if (groupHit) matchedGroups++;
    }
    if (matchedGroups === def.keywords.length) {
      const groupScore = def.keywords.length >= 2 ? 0.92 : 0.85;
      best = Math.max(best, groupScore);
    }
  }

  return best;
}

/**
 * Classifies a raw voice/text transcript into a structured intent result.
 */
export function recognizeIntent(rawText) {
  const { cleaned, strippedWake, hasWakeWord, tokens } = normalizeText(rawText);

  if (!cleaned) {
    return {
      status: 'UNKNOWN',
      confidence: 0,
      message: 'Samajh nahi aaya operator! Try "Aura khodo", "Truck bharo", or "Horn bajao".',
    };
  }

  if (hasWakeWord && !strippedWake) {
    return {
      status: 'MATCH',
      intent: AURA_INTENTS.GREET_AURA,
      label: 'Greet AURA',
      confidence: 1.0,
      raw: rawText,
    };
  }

  const scored = INTENT_DEFINITIONS.map((def) => ({
    intent: def.intent,
    label: def.label,
    score: scoreDefinition(def, strippedWake, tokens),
  }))
    .filter((item) => item.score >= 0.76)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return {
      status: 'UNKNOWN',
      confidence: 0,
      raw: rawText,
      message: 'Samajh nahi aaya! Say "Khodo", "Truck bharo", "Auto mode", or "Horn bajao".',
    };
  }

  const top = scored[0];
  const second = scored[1];

  // Prefer higher-level compound commands (Fill Truck / Auto Pilot / Unload) over generic single words
  if (second && top.score < 0.98 && top.score - second.score < 0.04) {
    const priorityOrder = [
      AURA_INTENTS.SOUND_HORN,
      AURA_INTENTS.AUTO_PILOT,
      AURA_INTENTS.FILL_TRUCK,
      AURA_INTENTS.UNLOAD_SOIL,
      AURA_INTENTS.START_DIGGING,
      AURA_INTENTS.STOP_OPERATION,
    ];
    const pTop = priorityOrder.indexOf(top.intent);
    const pSec = priorityOrder.indexOf(second.intent);
    if (pSec !== -1 && (pTop === -1 || pSec < pTop)) {
      return {
        status: 'MATCH',
        intent: second.intent,
        label: second.label,
        confidence: second.score,
        raw: rawText,
      };
    }
  }

  return {
    status: 'MATCH',
    intent: top.intent,
    label: top.label,
    confidence: top.score,
    raw: rawText,
  };
}
