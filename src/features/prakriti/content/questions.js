// Prakriti Check — question bank (en / hi).
// Source: owner's PRD, rewritten in plain words. Pending review by the clinic's Vaidya.
// Option values: 'V' | 'P' | 'K' (Prakriti), '0' | 'V' | 'P' | 'K' (Vikriti, '0' = balanced).
// Dosha names are deliberately kept out of all prompts and options.

const opt = (value, en, hi) => ({ value, en, hi })
const t = (en, hi) => ({ en, hi })

// `normal` (optional): label for the extra "no trouble / normal" answer on questions where a
// healthy person would otherwise have nothing to pick. It is scored like the "a bit of all
// three" answer ('M'): no single dosha stands out. Without it, the quiz shows "a bit of all three".
const pq = (n, domain, prompt, options, normal) => ({
  id: `q${n}`,
  domain,
  weight: n <= 10 ? 1.5 : 1,
  prompt,
  options,
  ...(normal ? { normal } : {}),
})

export const PRAKRITI_QUESTIONS = [
  pq(1, 'body', t('Since childhood, what is your body type?', 'बचपन से आपका शरीर कैसा है?'), [
    opt('V', 'Thin and lean — bones and joints show', 'दुबला-पतला — हड्डियाँ और जोड़ दिखते हैं'),
    opt('P', 'Medium — not thin, not heavy', 'बीच का — न पतला, न मोटा'),
    opt('K', 'Broad and heavy — strong, solid body', 'चौड़ा और भारी — मज़बूत, गठीला शरीर'),
  ]),
  pq(2, 'body', t('Since childhood, how does your weight behave?', 'बचपन से आपका वज़न कैसा रहता है?'), [
    opt('V', 'Hard to put on weight; it goes down quickly', 'वज़न मुश्किल से बढ़ता है, जल्दी घट जाता है'),
    opt('P', 'Stays about the same; easy to control', 'लगभग एक जैसा रहता है, आसानी से काबू में'),
    opt('K', 'Goes up easily; hard to bring down', 'आसानी से बढ़ जाता है, घटाना मुश्किल'),
  ]),
  pq(3, 'body', t('Since childhood, how is your skin?', 'बचपन से आपकी त्वचा (चमड़ी) कैसी है?'), [
    opt('V', 'Dry and rough; feels cool', 'सूखी और खुरदरी, छूने में ठंडी'),
    opt('P', 'Warm and a little oily; pimples or redness come easily', 'गरम और थोड़ी चिकनी, दाने या लाली जल्दी होती है'),
    opt('K', 'Soft, smooth and thick; stays moist', 'मुलायम, चिकनी और मोटी, नमी बनी रहती है'),
  ], t('Normal — no trouble with my skin', 'सामान्य — त्वचा में कोई दिक़्क़त नहीं')),
  pq(4, 'body', t('Since childhood, how is your hair?', 'बचपन से आपके बाल कैसे हैं?'), [
    opt('V', 'Dry, thin and tangle easily', 'सूखे, पतले और जल्दी उलझते हैं'),
    opt('P', 'Soft and straight; turned grey early', 'मुलायम और सीधे, जल्दी सफ़ेद होने लगे'),
    opt('K', 'Thick, shiny and full', 'घने, चमकदार और भरे हुए'),
  ], t('Normal — nothing special about my hair', 'सामान्य — बालों में कुछ ख़ास नहीं')),
  pq(5, 'body', t('Since childhood, how is your hunger?', 'बचपन से आपकी भूख कैसी है?'), [
    opt('V', 'Changes a lot — sometimes strong, sometimes very little', 'बदलती रहती है — कभी बहुत, कभी बहुत कम'),
    opt('P', 'Strong — I cannot stay hungry for long', 'तेज़ — ज़्यादा देर भूखे नहीं रह सकते'),
    opt('K', 'Low — I can easily skip a meal', 'कम — एक वक़्त का खाना आराम से छोड़ सकते हैं'),
  ], t('Normal — I feel hungry at meal times', 'सामान्य — खाने के समय पर भूख लगती है')),
  pq(6, 'body', t('Since childhood, how is your stomach and digestion?', 'बचपन से आपका पेट और पाचन कैसा है?'), [
    opt('V', 'Often gas, a swollen stomach or constipation', 'अक्सर गैस, पेट फूलना या क़ब्ज़'),
    opt('P', 'Food digests fast; often acidity, burning or loose motions', 'खाना जल्दी पचता है; अक्सर एसिडिटी, जलन या पतले दस्त'),
    opt('K', 'Food digests slowly; I feel heavy after eating', 'खाना धीरे पचता है, खाने के बाद भारीपन'),
  ], t('Normal — my stomach is usually fine', 'सामान्य — पेट आम तौर पर ठीक रहता है')),
  pq(7, 'body', t('Since childhood, how much do you feel thirsty?', 'बचपन से आपको प्यास कितनी लगती है?'), [
    opt('V', 'It changes; I often forget to drink water', 'बदलती रहती है, अक्सर पानी पीना भूल जाते हैं'),
    opt('P', 'A lot, and often; I like cold water', 'बहुत और बार-बार, ठंडा पानी अच्छा लगता है'),
    opt('K', 'Not much', 'ज़्यादा नहीं'),
  ], t('Normal — I drink water as usual', 'सामान्य — आम तौर पर जितना पीते हैं')),
  pq(8, 'body', t('Since childhood, how much do you sweat?', 'बचपन से आपको पसीना कितना आता है?'), [
    opt('V', 'Very little; my skin stays dry', 'बहुत कम, त्वचा सूखी रहती है'),
    opt('P', 'A lot; my body feels hot and sweat smells strong', 'बहुत ज़्यादा, शरीर गरम और पसीने में तेज़ गंध'),
    opt('K', 'Some; body stays cool, mild smell', 'थोड़ा, शरीर ठंडा रहता है, हल्की गंध'),
  ]),
  pq(9, 'body', t('Which weather troubles you the most?', 'आपको कौन-सा मौसम सबसे ज़्यादा परेशान करता है?'), [
    opt('V', 'Cold, dry winds — I like warm weather', 'ठंडी, सूखी हवा — गरम मौसम अच्छा लगता है'),
    opt('P', 'Heat and strong sun — I like cool weather', 'गर्मी और तेज़ धूप — ठंडा मौसम अच्छा लगता है'),
    opt('K', 'Damp, rainy cold — I feel heavy and lazy', 'नमी वाली, बरसाती ठंड — भारीपन और आलस आता है'),
  ], t('No weather troubles me much', 'कोई भी मौसम ज़्यादा परेशान नहीं करता')),
  pq(10, 'body', t('Since childhood, how is your sleep?', 'बचपन से आपकी नींद कैसी है?'), [
    opt('V', 'Light and broken; I wake up easily', 'कच्ची और टूटी-टूटी, जल्दी खुल जाती है'),
    opt('P', 'Good; 6–7 hours is enough', 'अच्छी, 6–7 घंटे काफ़ी हैं'),
    opt('K', 'Deep and long (8+ hours); hard to wake up', 'गहरी और लंबी (8+ घंटे), उठना मुश्किल'),
  ]),
  pq(11, 'body', t('Since childhood, how are your eyes?', 'बचपन से आपकी आँखें कैसी हैं?'), [
    opt('V', 'Small and dry; I blink a lot', 'छोटी और सूखी, बार-बार झपकती हैं'),
    opt('P', 'Medium; bright light hurts them', 'बीच के आकार की, तेज़ रोशनी में चुभन'),
    opt('K', 'Big and calm, with thick eyelashes', 'बड़ी और शांत, घनी पलकें'),
  ], t('Normal — nothing special about my eyes', 'सामान्य — आँखों में कुछ ख़ास नहीं')),
  pq(12, 'body', t('Since childhood, how are your nails?', 'बचपन से आपके नाखून कैसे हैं?'), [
    opt('V', 'Thin and dry; break easily', 'पतले और सूखे, जल्दी टूटते हैं'),
    opt('P', 'Pink and soft', 'गुलाबी और मुलायम'),
    opt('K', 'Thick, smooth and strong', 'मोटे, चिकने और मज़बूत'),
  ], t('Normal — nothing special about my nails', 'सामान्य — नाखूनों में कुछ ख़ास नहीं')),
  pq(13, 'body', t('Since childhood, how are your joints?', 'बचपन से आपके जोड़ (घुटने, कोहनी आदि) कैसे हैं?'), [
    opt('V', 'They often make a cracking sound', 'अक्सर कट-कट की आवाज़ करते हैं'),
    opt('P', 'Loose and flexible; feel warm', 'ढीले और लचीले, छूने में गरम'),
    opt('K', 'Strong and well padded', 'मज़बूत और भरे हुए'),
  ], t('Normal — no trouble with my joints', 'सामान्य — जोड़ों में कोई दिक़्क़त नहीं')),
  pq(14, 'body', t('Since childhood, how long can you work without getting tired?', 'बचपन से आप कितनी देर बिना थके काम कर पाते हैं?'), [
    opt('V', 'I start fast but get tired soon', 'जोश से शुरू करते हैं, पर जल्दी थक जाते हैं'),
    opt('P', 'Quite long; I push hard to finish', 'काफ़ी देर तक, काम पूरा करने तक लगे रहते हैं'),
    opt('K', 'I start slow, but keep going for a long time', 'धीरे शुरू करते हैं, पर बहुत देर तक चलते रहते हैं'),
  ]),
  pq(15, 'body', t('How do you usually walk?', 'आप आम तौर पर कैसे चलते हैं?'), [
    opt('V', 'Fast, a little hurried', 'तेज़, थोड़ी जल्दबाज़ी में'),
    opt('P', 'Quick and straight to where I am going', 'तेज़ और सीधे अपनी जगह की ओर'),
    opt('K', 'Slow and steady', 'धीरे और आराम से'),
  ]),
  pq(16, 'body', t('How do you usually speak?', 'आप आम तौर पर कैसे बोलते हैं?'), [
    opt('V', 'Fast, and I talk a lot', 'तेज़, और बहुत बातें करते हैं'),
    opt('P', 'Clear and to the point', 'साफ़-साफ़ और काम की बात'),
    opt('K', 'Slow, with a deep voice', 'धीरे, भारी आवाज़ में'),
  ]),
  pq(17, 'mind', t('How do you learn and remember things?', 'आप चीज़ें कैसे सीखते और याद रखते हैं?'), [
    opt('V', 'I learn fast but forget fast', 'जल्दी सीखते हैं, जल्दी भूल जाते हैं'),
    opt('P', 'I understand quickly and remember well', 'जल्दी समझते हैं और अच्छी तरह याद रखते हैं'),
    opt('K', 'I learn slowly but never forget', 'धीरे सीखते हैं, पर लंबे समय तक याद रहता है'),
  ]),
  pq(18, 'mind', t('When you are under stress, what happens?', 'तनाव या टेंशन में आपके साथ क्या होता है?'), [
    opt('V', 'I get worried and nervous', 'घबराहट और चिंता होती है'),
    opt('P', 'I get angry or irritated', 'गुस्सा या चिड़चिड़ापन आता है'),
    opt('K', 'I go quiet and feel low', 'चुप हो जाते हैं, मन उदास-सा हो जाता है'),
  ]),
  pq(19, 'mind', t('How do you make decisions?', 'आप फ़ैसले कैसे लेते हैं?'), [
    opt('V', 'I keep changing my mind', 'बार-बार मन बदलता है'),
    opt('P', 'Quickly, and I stick to them', 'जल्दी, और उस पर टिके रहते हैं'),
    opt('K', 'Slowly, after thinking a lot', 'धीरे, अच्छी तरह सोच-समझकर'),
  ]),
  pq(20, 'mind', t('What is your nature like?', 'आपका स्वभाव कैसा है?'), [
    opt('V', 'Cheerful, but my mood changes quickly', 'ख़ुशमिज़ाज, पर मूड जल्दी बदलता है'),
    opt('P', 'Full of drive; I like to win', 'जोश से भरा, आगे रहना पसंद है'),
    opt('K', 'Calm, caring and patient', 'शांत, प्यार करने वाला और धैर्य वाला'),
  ]),
  pq(21, 'mind', t('On a normal day, how is your energy?', 'आम दिन में आपकी ताक़त (एनर्जी) कैसी रहती है?'), [
    opt('V', 'Up and down — sometimes a lot, sometimes none', 'ऊपर-नीचे — कभी बहुत, कभी बिल्कुल नहीं'),
    opt('P', 'Highest at midday; I get worn out if I overwork', 'दोपहर में सबसे ज़्यादा, ज़्यादा काम से थककर चूर'),
    opt('K', 'Same all day, but slow in the morning', 'दिन भर एक जैसी, पर सुबह सुस्ती'),
  ]),
  pq(22, 'mind', t('How do you feel about a fixed daily routine?', 'रोज़ एक जैसा काम (तय दिनचर्या) आपको कैसा लगता है?'), [
    opt('V', 'I like change; the same routine bores me', 'बदलाव पसंद है, एक जैसा काम बोर करता है'),
    opt('P', 'I like a plan and getting work done on time', 'प्लान से चलना और काम समय पर पूरा करना पसंद है'),
    opt('K', 'I love a fixed routine; I do not like change', 'तय दिनचर्या बहुत पसंद है, बदलाव अच्छा नहीं लगता'),
  ]),
  pq(23, 'mind', t('If a meal is late, what happens?', 'अगर खाना देर से मिले तो क्या होता है?'), [
    opt('V', 'When busy, I forget to eat', 'काम में लगे हों तो खाना भूल जाते हैं'),
    opt('P', 'I get irritated or angry', 'चिड़चिड़ापन या गुस्सा आता है'),
    opt('K', 'No problem; I can skip it easily', 'कोई दिक़्क़त नहीं, आराम से छोड़ सकते हैं'),
  ]),
  pq(24, 'mind', t('How do you start new work?', 'आप नया काम कैसे शुरू करते हैं?'), [
    opt('V', 'I start many things but finish few', 'कई काम शुरू करते हैं, पूरे कम होते हैं'),
    opt('P', 'I make a plan and keep going till it is done', 'प्लान बनाकर, पूरा होने तक लगे रहते हैं'),
    opt('K', 'I take time to start, but then I do not stop', 'शुरू करने में देर लगती है, पर फिर रुकते नहीं'),
  ]),
]

const vq = (n, area, prompt, options) => ({ id: `v${n}`, area, prompt, options })

export const VIKRITI_QUESTIONS = [
  vq(1, t('Stomach', 'पेट'), t('In the last 2 weeks, how has your stomach been?', 'पिछले 2 हफ़्तों में आपका पेट कैसा रहा?'), [
    opt('0', 'Fine — no trouble', 'ठीक — कोई दिक़्क़त नहीं'),
    opt('V', 'Gas, a swollen stomach or constipation', 'गैस, पेट फूलना या क़ब्ज़'),
    opt('P', 'Acidity, burning or loose motions', 'एसिडिटी, जलन या पतले दस्त'),
    opt('K', 'Heaviness, slow digestion or phlegm (cough)', 'भारीपन, देर से पचना या बलगम'),
  ]),
  vq(2, t('Energy', 'ताक़त'), t('In the last 2 weeks, how has your energy been?', 'पिछले 2 हफ़्तों में आपकी ताक़त (एनर्जी) कैसी रही?'), [
    opt('0', 'Fine — same as usual', 'ठीक — पहले जैसी'),
    opt('V', 'Restless, but tired inside', 'बेचैनी, पर अंदर से थकान'),
    opt('P', 'Worn out and irritated', 'थककर चूर और चिड़चिड़ापन'),
    opt('K', 'Lazy and sleepy, mostly after meals', 'आलस और नींद, ख़ासकर खाने के बाद'),
  ]),
  vq(3, t('Sleep', 'नींद'), t('In the last 2 weeks, how has your sleep been?', 'पिछले 2 हफ़्तों में आपकी नींद कैसी रही?'), [
    opt('0', 'Fine — I sleep well', 'ठीक — अच्छी नींद आती है'),
    opt('V', 'Hard to fall asleep, or I wake up at 2–4 at night', 'नींद देर से आती है, या रात 2–4 बजे आँख खुल जाती है'),
    opt('P', 'I feel hot, or bad dreams break my sleep', 'गर्मी लगती है, या सपनों से नींद टूटती है'),
    opt('K', 'I sleep too much and wake up heavy', 'ज़रूरत से ज़्यादा सोना, उठने पर भारीपन'),
  ]),
  vq(4, t('Skin and body heat', 'त्वचा और शरीर की गर्मी'), t('In the last 2 weeks, how have your skin and body heat been?', 'पिछले 2 हफ़्तों में आपकी त्वचा और शरीर की गर्मी कैसी रही?'), [
    opt('0', 'Normal', 'सामान्य'),
    opt('V', 'Very dry skin; cold hands and feet', 'त्वचा बहुत सूखी, हाथ-पैर ठंडे'),
    opt('P', 'Rashes, or too much heat in the body', 'दाने-चकत्ते, या शरीर में ज़्यादा गर्मी'),
    opt('K', 'Swelling or a puffy face and feet', 'सूजन, या चेहरा-पैर फूले-फूले'),
  ]),
  vq(5, t('Mind and mood', 'मन और मूड'), t('In the last 2 weeks, how has your mind and mood been?', 'पिछले 2 हफ़्तों में आपका मन और मूड कैसा रहा?'), [
    opt('0', 'Calm and fine', 'शांत और ठीक'),
    opt('V', 'Worried, or my mind keeps wandering', 'घबराहट, या मन भटकता रहा'),
    opt('P', 'Quick to get angry', 'बात-बात पर गुस्सा'),
    opt('K', 'No interest in anything; head feels heavy', 'किसी काम में मन नहीं लगता, सिर भारी-सा'),
  ]),
  vq(6, t('Weight and hunger', 'वज़न और भूख'), t('In the last 2 weeks, has your weight or hunger changed?', 'पिछले 2 हफ़्तों में क्या आपका वज़न या भूख बदली?'), [
    opt('0', 'No — same as before', 'नहीं — पहले जैसा'),
    opt('V', 'Weight went down, or hunger comes and goes', 'वज़न घटा, या भूख का कोई ठिकाना नहीं'),
    opt('P', 'I feel very hungry now', 'अब बहुत ज़्यादा भूख लगती है'),
    opt('K', 'Weight went up, or I feel less hungry', 'वज़न बढ़ा, या भूख कम लगती है'),
  ]),
]

export const ACTIVITY_LEVELS = [
  { value: 'sedentary', en: 'Mostly sitting', hi: 'ज़्यादातर बैठे रहते हैं', hint: t('Desk or shop work, little walking', 'बैठकर काम (दफ़्तर/दुकान), कम चलना-फिरना') },
  { value: 'light', en: 'A little active', hi: 'थोड़ा चलना-फिरना', hint: t('Walking or light exercise 1–3 days a week', 'हफ़्ते में 1–3 दिन टहलना या हल्का व्यायाम') },
  { value: 'moderate', en: 'Fairly active', hi: 'ठीक-ठाक मेहनत', hint: t('Exercise or active work 3–5 days a week', 'हफ़्ते में 3–5 दिन व्यायाम या मेहनत का काम') },
  { value: 'very', en: 'Very active', hi: 'बहुत मेहनत', hint: t('Hard exercise 6–7 days a week', 'हफ़्ते में 6–7 दिन मेहनत वाला व्यायाम') },
  { value: 'extra', en: 'Hard physical work', hi: 'बहुत ज़्यादा मेहनत', hint: t('Heavy physical work (farm, labour) or training twice a day', 'भारी शारीरिक काम (खेती, मज़दूरी) या दिन में दो बार कसरत') },
]

export const GOALS = [
  { value: 'maintain', en: 'Stay as I am', hi: 'जैसा हूँ, वैसा बना रहूँ', hint: t('Keep weight and energy steady', 'वज़न और ऊर्जा एक-सी बनी रहे') },
  { value: 'fatLoss', en: 'Lose fat', hi: 'चर्बी कम करना', hint: t('Slow, safe weight loss', 'धीरे-धीरे, सुरक्षित तरीक़े से वज़न घटाना') },
  { value: 'leanMass', en: 'Build strength', hi: 'ताक़त बढ़ाना', hint: t('Gain muscle, not fat', 'चर्बी नहीं, मांसपेशियाँ बढ़ें') },
  { value: 'digestion', en: 'Better digestion', hi: 'पाचन सुधारना', hint: t('Less gas, acidity or heaviness', 'गैस, एसिडिटी या भारीपन कम हो') },
]

export const DIETS = [
  { value: 'veg', en: 'Vegetarian', hi: 'शाकाहारी' },
  { value: 'egg', en: 'Vegetarian + eggs', hi: 'शाकाहारी + अंडा' },
  { value: 'nonveg', en: 'Non-vegetarian', hi: 'मांसाहारी' },
  { value: 'jain', en: 'Jain (no onion, garlic or root vegetables)', hi: 'जैन (प्याज़, लहसुन, ज़मीकंद नहीं)' },
]

export const CONDITIONS = [
  { value: 'diabetes', en: 'Diabetes (sugar)', hi: 'डायबिटीज़ (शुगर)' },
  { value: 'highBp', en: 'High blood pressure', hi: 'हाई ब्लड प्रेशर (बीपी)' },
  { value: 'heart', en: 'Heart disease', hi: 'दिल की बीमारी' },
  { value: 'kidney', en: 'Kidney disease', hi: 'किडनी (गुर्दे) की बीमारी' },
  { value: 'liver', en: 'Liver disease', hi: 'लिवर (जिगर) की बीमारी' },
  { value: 'thyroid', en: 'Thyroid problem', hi: 'थायरॉइड की समस्या' },
  { value: 'eatingDisorder', en: 'Eating problem, like starving on purpose or vomiting after meals (now or before)', hi: 'खाने से जुड़ा विकार, जैसे जान-बूझकर भूखे रहना या खाकर उल्टी करना (अभी या पहले)' },
]

// Deterministic option order per question id: FNV-1a hash → LCG → Fisher-Yates.
// Same order on every visit and every device; never uses Math.random.
function hashString(str) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h >>> 0
}

export function shuffledOptions(question) {
  const out = question.options.slice()
  // Salt chosen so that first options spread evenly across doshas; changing it reorders every question.
  let seed = hashString(`prakriti-check:${question.id}`) || 1
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
