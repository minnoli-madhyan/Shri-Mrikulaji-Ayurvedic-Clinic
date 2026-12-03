// Prakriti Check — question bank (en / hi).
// Source: owner's PRD, rewritten in plain words. Pending review by the clinic's Vaidya.
// Option values: 'V' | 'P' | 'K' (Prakriti), '0' | 'V' | 'P' | 'K' (Vikriti, '0' = balanced).
// Dosha names are deliberately kept out of all prompts and options.

const opt = (value, en, hi) => ({ value, en, hi })
const t = (en, hi) => ({ en, hi })

const pq = (n, domain, prompt, options) => ({
  id: `q${n}`,
  domain,
  weight: n <= 10 ? 1.5 : 1,
  prompt,
  options,
})

export const PRAKRITI_QUESTIONS = [
  pq(1, 'body', t('Over most of your life, your body frame has been…', 'बचपन से अब तक ज़्यादातर, आपके शरीर की बनावट कैसी रही है?'), [
    opt('V', 'Thin and narrow, with joints that show', 'पतला और छरहरा, जोड़ और हड्डियाँ उभरी हुई'),
    opt('P', 'Medium build, with well-proportioned muscles', 'मध्यम बनावट, संतुलित मांसपेशियाँ'),
    opt('K', 'Broad, heavy and solid', 'चौड़ा, भारी और ठोस'),
  ]),
  pq(2, 'body', t('Over most of your life, how has your weight behaved?', 'ज़्यादातर ज़िंदगी में आपका वज़न कैसा रहा है?'), [
    opt('V', 'Hard to gain; I lose weight quickly', 'मुश्किल से बढ़ता है, जल्दी घट जाता है'),
    opt('P', 'Moderate; easy to keep under control', 'मध्यम रहता है, आसानी से काबू में रहता है'),
    opt('K', 'I gain easily and find it hard to lose', 'आसानी से बढ़ जाता है, घटाना मुश्किल होता है'),
  ]),
  pq(3, 'body', t('By nature (most of your life), your skin has been…', 'स्वभाव से (ज़्यादातर ज़िंदगी में) आपकी त्वचा कैसी रही है?'), [
    opt('V', 'Dry, rough, thin and cool to touch', 'रूखी, खुरदरी, पतली और छूने में ठंडी'),
    opt('P', 'Warm, a little oily, gets redness or pimples', 'गरम, थोड़ी तैलीय, लाली या मुँहासे होते हैं'),
    opt('K', 'Thick, smooth, cool and well moisturised', 'मोटी, चिकनी, ठंडी और नमी वाली'),
  ]),
  pq(4, 'body', t('Over most of your life, your hair has been…', 'ज़्यादातर ज़िंदगी में आपके बाल कैसे रहे हैं?'), [
    opt('V', 'Dry, frizzy and thin', 'रूखे, उलझे हुए और पतले'),
    opt('P', 'Fine and straight, started greying early', 'महीन और सीधे, जल्दी सफ़ेद होने लगे'),
    opt('K', 'Thick, dense, shiny and wavy', 'घने, मोटे, चमकदार और लहरदार'),
  ]),
  pq(5, 'body', t('Over most of your life, your hunger has usually been…', 'ज़्यादातर ज़िंदगी में आपकी भूख कैसी रही है?'), [
    opt('V', 'Irregular — sometimes strong, sometimes low', 'अनियमित — कभी तेज़, कभी बहुत कम'),
    opt('P', 'Sharp — I can’t bear staying hungry', 'तेज़ — भूख बर्दाश्त नहीं होती'),
    opt('K', 'Mild — I can skip a meal easily', 'हल्की — एक वक़्त का खाना आसानी से छोड़ सकते हैं'),
  ]),
  pq(6, 'body', t('By nature (most of your life), your digestion and bowel habit have been…', 'स्वभाव से (ज़्यादातर ज़िंदगी में) आपका पाचन और पेट साफ़ होना कैसा रहा है?'), [
    opt('V', 'Gas, bloating or constipation are common', 'गैस, पेट फूलना या कब्ज़ अक्सर रहती है'),
    opt('P', 'Fast digestion, with acidity or loose stools', 'जल्दी पचता है, एसिडिटी या पतला दस्त होता है'),
    opt('K', 'Slow; I feel heavy after meals but stay regular', 'धीमा पाचन, खाने के बाद भारीपन, पर पेट नियमित'),
  ]),
  pq(7, 'body', t('Over most of your life, your thirst has been…', 'ज़्यादातर ज़िंदगी में आपको प्यास कैसी लगती रही है?'), [
    opt('V', 'It varies; I often forget to drink water', 'कभी ज़्यादा कभी कम, पानी पीना अक्सर याद नहीं रहता'),
    opt('P', 'Frequent and strong; I like cold drinks', 'बार-बार और तेज़ प्यास, ठंडा पानी अच्छा लगता है'),
    opt('K', 'Low to moderate', 'कम से मध्यम'),
  ]),
  pq(8, 'body', t('By nature (most of your life), how much do you sweat?', 'स्वभाव से (ज़्यादातर ज़िंदगी में) आपको पसीना कितना आता है?'), [
    opt('V', 'Very little; my skin stays dry', 'बहुत कम, त्वचा सूखी रहती है'),
    opt('P', 'A lot; I feel warm and the smell is strong', 'बहुत ज़्यादा, शरीर गरम और पसीने में तेज़ गंध'),
    opt('K', 'Moderate; body feels cool, mild smell', 'मध्यम, शरीर ठंडा, हल्की गंध'),
  ]),
  pq(9, 'body', t('All your life, which weather has troubled you the most?', 'पूरी ज़िंदगी आपको कौन-सा मौसम सबसे ज़्यादा परेशान करता रहा है?'), [
    opt('V', 'Cold, dry wind bothers me most; I like warm, humid weather', 'ठंडी, सूखी हवा सबसे ज़्यादा; गरम और उमस वाला मौसम अच्छा लगता है'),
    opt('P', 'Heat and strong sun bother me most; I like cool weather', 'गर्मी और तेज़ धूप सबसे ज़्यादा; ठंडक अच्छी लगती है'),
    opt('K', 'Damp, cloudy cold makes me heavy and sluggish; I like warm, dry weather', 'नमी वाली, बादल भरी ठंड में भारीपन-सुस्ती; गरम और सूखा मौसम अच्छा लगता है'),
  ]),
  pq(10, 'body', t('Over most of your life, your sleep has been…', 'ज़्यादातर ज़िंदगी में आपकी नींद कैसी रही है?'), [
    opt('V', 'Light and broken; I wake up easily', 'हल्की और टूटी-टूटी, जल्दी खुल जाती है'),
    opt('P', 'Sound; about 6–7 hours is enough', 'अच्छी, 6–7 घंटे काफ़ी होते हैं'),
    opt('K', 'Deep and long, 8+ hours; hard to wake up', 'गहरी और लंबी, 8+ घंटे; उठना मुश्किल'),
  ]),
  pq(11, 'body', t('By nature (most of your life), your eyes are…', 'स्वभाव से (ज़्यादातर ज़िंदगी में) आपकी आँखें कैसी रही हैं?'), [
    opt('V', 'Small and dry; I blink often', 'छोटी और सूखी, बार-बार झपकती हैं'),
    opt('P', 'Sharp, medium-sized, sensitive to bright light', 'तेज़ नज़र, मध्यम आकार, तेज़ रोशनी में चुभन'),
    opt('K', 'Large, calm and moist, with thick lashes', 'बड़ी, शांत और नम, घनी पलकें'),
  ]),
  pq(12, 'body', t('By nature (most of your life), your fingernails have been…', 'स्वभाव से (ज़्यादातर ज़िंदगी में) आपके नाखून कैसे रहे हैं?'), [
    opt('V', 'Dry and thin; they break easily', 'सूखे और पतले, जल्दी टूट जाते हैं'),
    opt('P', 'Pink and of medium thickness', 'गुलाबी और मध्यम मोटाई के'),
    opt('K', 'Thick, smooth and strong', 'मोटे, चिकने और मज़बूत'),
  ]),
  pq(13, 'body', t('Over most of your life, your joints have been…', 'ज़्यादातर ज़िंदगी में आपके जोड़ कैसे रहे हैं?'), [
    opt('V', 'They often crack or pop', 'अक्सर चटकते हैं या कट-कट की आवाज़ करते हैं'),
    opt('P', 'Flexible and warm to touch', 'लचीले और छूने में गरम'),
    opt('K', 'Sturdy and well-cushioned, they move smoothly', 'मज़बूत और भरे हुए, आराम से चलते हैं'),
  ]),
  pq(14, 'body', t('Over most of your life, your stamina has been…', 'ज़्यादातर ज़िंदगी में आपकी ताक़त और सहनशक्ति कैसी रही है?'), [
    opt('V', 'Quick bursts of energy, but I tire fast', 'जोश जल्दी आता है, पर थकान भी जल्दी'),
    opt('P', 'Moderate to high; I push hard to reach a goal', 'मध्यम से अच्छी; लक्ष्य पाने तक पूरा ज़ोर लगाते हैं'),
    opt('K', 'Slow to start, but I can keep going for long', 'शुरुआत धीमी, पर देर तक बिना थके काम'),
  ]),
  pq(15, 'body', t('Most of your life, the way you walk has been…', 'ज़्यादातर ज़िंदगी में आपकी चाल कैसी रही है?'), [
    opt('V', 'Fast and restless', 'तेज़ और बेचैन'),
    opt('P', 'Brisk and purposeful', 'फुर्तीली, सीधे मंज़िल की ओर'),
    opt('K', 'Slow and steady', 'धीमी और स्थिर'),
  ]),
  pq(16, 'body', t('By nature (most of your life), the way you speak is…', 'स्वभाव से (ज़्यादातर ज़िंदगी में) आपके बोलने का ढंग कैसा रहा है?'), [
    opt('V', 'Fast; I talk a lot', 'तेज़, बहुत बातें करना'),
    opt('P', 'Clear, sharp and to the point', 'साफ़, तीखा और मुद्दे की बात'),
    opt('K', 'Deep voice, slow and measured', 'भारी आवाज़, धीरे और सोच-समझकर'),
  ]),
  pq(17, 'mind', t('All your life, how have you learned and remembered things?', 'पूरी ज़िंदगी आप चीज़ें कैसे सीखते और याद रखते आए हैं?'), [
    opt('V', 'I learn fast but forget fast', 'जल्दी सीखना, जल्दी भूल जाना'),
    opt('P', 'I grasp things sharply and recall them well', 'जल्दी समझना और अच्छी तरह याद रखना'),
    opt('K', 'I learn slowly but remember for a long time', 'धीरे सीखना, पर बहुत समय तक याद रखना'),
  ]),
  pq(18, 'mind', t('Over most of your life, under stress you tend to…', 'ज़्यादातर ज़िंदगी में तनाव होने पर आपके साथ क्या होता है?'), [
    opt('V', 'Feel anxious and worried', 'घबराहट और चिंता होती है'),
    opt('P', 'Get angry or irritated', 'गुस्सा या चिड़चिड़ापन आता है'),
    opt('K', 'Withdraw and become slow', 'चुप हो जाते हैं और सुस्ती आ जाती है'),
  ]),
  pq(19, 'mind', t('By nature (most of your life), how do you make decisions?', 'स्वभाव से (ज़्यादातर ज़िंदगी में) आप फ़ैसले कैसे लेते हैं?'), [
    opt('V', 'I keep changing my mind', 'बार-बार मन बदलता है, फ़ैसला मुश्किल'),
    opt('P', 'Quickly and firmly', 'जल्दी और पक्का'),
    opt('K', 'Slowly and carefully', 'धीरे और सोच-समझकर'),
  ]),
  pq(20, 'mind', t('Over most of your life, your nature has been…', 'ज़्यादातर ज़िंदगी में आपका स्वभाव कैसा रहा है?'), [
    opt('V', 'Enthusiastic, but my mood changes quickly', 'उत्साही, पर मूड जल्दी बदलता है'),
    opt('P', 'Passionate and competitive', 'जोशीला, आगे निकलने की चाह'),
    opt('K', 'Calm, caring and steady', 'शांत, प्यार भरा और स्थिर'),
  ]),
  pq(21, 'mind', t('On a typical day (most of your life), your energy…', 'आम दिनों में (ज़्यादातर ज़िंदगी में) आपकी ऊर्जा कैसी रहती है?'), [
    opt('V', 'Comes and goes in waves', 'लहरों की तरह — कभी बहुत, कभी बिलकुल नहीं'),
    opt('P', 'Peaks around midday; I burn out if I overwork', 'दोपहर में सबसे ज़्यादा; ज़्यादा काम से थककर चूर'),
    opt('K', 'Stays steady all day, but I am slow in the morning', 'दिन भर एक-सी, पर सुबह सुस्ती रहती है'),
  ]),
  pq(22, 'mind', t('All your life, how have you felt about routine and change?', 'पूरी ज़िंदगी आपको रोज़ का ढर्रा और बदलाव कैसे लगते रहे हैं?'), [
    opt('V', 'I like variety; routine bores me', 'नयापन पसंद, एक-सा ढर्रा जल्दी उबाऊ लगता है'),
    opt('P', 'I like structure and getting things done', 'व्यवस्था पसंद, काम समय पर पूरा हो'),
    opt('K', 'I love a fixed routine and dislike change', 'तय दिनचर्या पसंद, बदलाव अच्छा नहीं लगता'),
  ]),
  pq(23, 'mind', t('Over most of your life, how have you been about meal times?', 'ज़्यादातर ज़िंदगी में खाने के समय को लेकर आप कैसे रहे हैं?'), [
    opt('V', 'I forget to eat when I am busy', 'काम में लगे हों तो खाना भूल जाते हैं'),
    opt('P', 'I get irritable if a meal is late', 'खाना देर से मिले तो चिड़चिड़ापन होता है'),
    opt('K', 'I can skip a meal without trouble', 'एक वक़्त का खाना छूट जाए तो कोई दिक़्क़त नहीं'),
  ]),
  pq(24, 'mind', t('All your life, how have you usually started new things?', 'पूरी ज़िंदगी आप नए काम आम तौर पर कैसे शुरू करते आए हैं?'), [
    opt('V', 'I start many things but finish few', 'कई काम शुरू करते हैं, पूरे कम होते हैं'),
    opt('P', 'I plan and keep pushing until it is done', 'योजना बनाकर, पूरा होने तक लगे रहते हैं'),
    opt('K', 'Slow to start, but very steady once I begin', 'शुरू करने में देर, पर शुरू करके लगातार टिके रहते हैं'),
  ]),
]

const vq = (n, area, prompt, options) => ({ id: `v${n}`, area, prompt, options })

export const VIKRITI_QUESTIONS = [
  vq(1, t('Digestion & gut', 'पाचन और पेट'), t('In the last 2 weeks, how has your digestion been?', 'पिछले 2 हफ़्तों में आपका पाचन कैसा रहा?'), [
    opt('0', 'Comfortable, no trouble', 'ठीक, कोई परेशानी नहीं'),
    opt('V', 'Bloating, gas, or dry and hard stools', 'पेट फूलना, गैस, या सूखा-कड़ा मल'),
    opt('P', 'Acidity, burning, or loose stools', 'एसिडिटी, जलन, या पतला दस्त'),
    opt('K', 'Heaviness, slow digestion, or mucus', 'भारीपन, सुस्त पाचन, या बलगम'),
  ]),
  vq(2, t('Energy & fatigue', 'ऊर्जा और थकान'), t('In the last 2 weeks, how has your energy been?', 'पिछले 2 हफ़्तों में आपकी ऊर्जा कैसी रही?'), [
    opt('0', 'Steady', 'ठीक-ठाक, एक-सी'),
    opt('V', 'Restless and wired, yet tired', 'बेचैनी, पर अंदर से थकान'),
    opt('P', 'Burnt out and irritable', 'थककर चूर और चिड़चिड़ापन'),
    opt('K', 'Lazy and sleepy, especially after meals', 'आलस और नींद, ख़ासकर खाने के बाद'),
  ]),
  vq(3, t('Sleep quality', 'नींद'), t('In the last 2 weeks, how has your sleep been?', 'पिछले 2 हफ़्तों में आपकी नींद कैसी रही?'), [
    opt('0', 'Restful', 'आरामदायक, पूरी नींद'),
    opt('V', 'Trouble sleeping, or waking at 2–4 AM', 'नींद न आना, या रात 2–4 बजे आँख खुल जाना'),
    opt('P', 'Feeling hot or vivid dreams disturb my sleep', 'गर्मी लगना या तेज़ सपनों से नींद टूटना'),
    opt('K', 'Oversleeping and waking up groggy', 'ज़रूरत से ज़्यादा सोना, उठने पर भारीपन'),
  ]),
  vq(4, t('Skin & body temperature', 'त्वचा और शरीर का तापमान'), t('In the last 2 weeks, how have your skin and body temperature been?', 'पिछले 2 हफ़्तों में आपकी त्वचा और शरीर का तापमान कैसा रहा?'), [
    opt('0', 'Normal', 'सामान्य'),
    opt('V', 'Extra dry skin, cold hands and feet', 'त्वचा बहुत रूखी, हाथ-पैर ठंडे'),
    opt('P', 'Rashes, or too much body heat', 'दाने-चकत्ते, या शरीर में ज़्यादा गर्मी'),
    opt('K', 'Puffiness or water retention', 'सूजन, या शरीर में पानी रुकना'),
  ]),
  vq(5, t('Mind & mood', 'मन और मूड'), t('In the last 2 weeks, how have your mind and mood been?', 'पिछले 2 हफ़्तों में आपका मन और मूड कैसा रहा?'), [
    opt('0', 'Calm and clear', 'शांत और साफ़'),
    opt('V', 'Anxious or scattered', 'घबराहट, या मन भटकता रहा'),
    opt('P', 'Short-tempered', 'बात-बात पर गुस्सा'),
    opt('K', 'Unmotivated or foggy', 'मन न लगना, दिमाग़ भारी-सा'),
  ]),
  vq(6, t('Weight & appetite change', 'वज़न और भूख में बदलाव'), t('In the last 2 weeks, has your weight or appetite changed?', 'पिछले 2 हफ़्तों में क्या आपके वज़न या भूख में बदलाव आया?'), [
    opt('0', 'No, stable', 'नहीं, सब पहले जैसा'),
    opt('V', 'Weight dropped, or hunger comes and goes', 'वज़न घटा, या भूख का कोई ठिकाना नहीं'),
    opt('P', 'Hunger has become very strong', 'भूख बहुत तेज़ लगने लगी'),
    opt('K', 'Weight went up, or appetite is low', 'वज़न बढ़ा, या भूख कम हो गई'),
  ]),
]

export const ACTIVITY_LEVELS = [
  { value: 'sedentary', en: 'Mostly sitting', hi: 'ज़्यादातर बैठे रहना', hint: t('Desk or shop work, little walking', 'बैठकर काम (दफ़्तर/दुकान), कम चलना-फिरना') },
  { value: 'light', en: 'Lightly active', hi: 'थोड़ा सक्रिय', hint: t('Walking or light exercise 1–3 days a week', 'हफ़्ते में 1–3 दिन टहलना या हल्का व्यायाम') },
  { value: 'moderate', en: 'Moderately active', hi: 'मध्यम सक्रिय', hint: t('Exercise or active work 3–5 days a week', 'हफ़्ते में 3–5 दिन व्यायाम या मेहनत का काम') },
  { value: 'very', en: 'Very active', hi: 'बहुत सक्रिय', hint: t('Hard exercise 6–7 days a week', 'हफ़्ते में 6–7 दिन मेहनत वाला व्यायाम') },
  { value: 'extra', en: 'Extremely active', hi: 'बहुत ज़्यादा सक्रिय', hint: t('Heavy physical work (farm, labour) or training twice a day', 'भारी शारीरिक काम (खेती, मज़दूरी) या दिन में दो बार कसरत') },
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
  { value: 'eatingDisorder', en: 'Eating disorder (now or in the past)', hi: 'खाने से जुड़ा विकार, जैसे जान-बूझकर भूखे रहना या खाकर उल्टी करना (अभी या पहले)' },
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
