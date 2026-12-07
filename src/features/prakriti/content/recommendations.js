// Recommendation content for Prakriti Check (English + Hindi).
// Source: owner's PRD table. To be reviewed by the clinic's Vaidya before launch.
// No cure claims and no medicine doses here.
//
// Tags used by the plan filters (engine/plan.js):
//   nonveg, egg, onionGarlic  → removed per diet
//   highIntensity             → removed on any red flag or age ≥ 65
//   sweet, ghee               → removed (diabetes note added) when diabetic
//   salt                      → removed (high-BP note added) for high BP
//   dairy                     → informational only for now
// Filters never touch `limit` lists, so items there can carry tags honestly
// (e.g. "sour pickles" → salt) without being dropped.

/** @typedef {{en:string, hi:string, tags:string[]}} Item */

/** @type {Record<string, Item>} */
export const ITEMS = {
  // ── Ahara principle (first line of "favour") ──
  'ahara.vata': {
    en: 'Nourishing (Brimhana) meals: warm, moist and freshly cooked',
    hi: 'पोषण देने वाला (बृंहण) भोजन: गरम, स्निग्ध और ताज़ा बना हुआ',
    tags: [],
  },
  'ahara.pitta': {
    en: 'Calming (Shamana) meals: cool or lukewarm, not too spicy',
    hi: 'शांत करने वाला (शमन) भोजन: ठंडा या गुनगुना, कम मसालेदार',
    tags: [],
  },
  'ahara.kapha': {
    en: 'Lightening (Langhana) meals: warm, light and dry',
    hi: 'हल्का करने वाला (लंघन) भोजन: गरम, हल्का और रूखा',
    tags: [],
  },
  'ahara.sama': {
    en: 'Seasonal, balanced home-cooked meals',
    hi: 'मौसम के अनुसार संतुलित, घर का बना भोजन',
    tags: [],
  },

  // ── Tastes (rasa) ──
  'taste.sweet': {
    en: 'Sweet – naturally sweet foods like rice, wheat and ripe fruits',
    hi: 'मीठा – प्राकृतिक मीठी चीज़ें जैसे चावल, गेहूँ और पके फल',
    tags: ['sweet'],
  },
  'taste.sour': {
    en: 'Sour – lemon, amla, a little tamarind',
    hi: 'खट्टा – नींबू, आंवला, थोड़ी इमली',
    tags: [],
  },
  'taste.salty': {
    en: 'Salty – in moderation, rock salt preferred',
    hi: 'नमकीन – संतुलित मात्रा में, सेंधा नमक बेहतर',
    tags: ['salt'],
  },
  'taste.bitter': {
    en: 'Bitter – karela, methi, leafy greens',
    hi: 'कड़वा – करेला, मेथी, हरी पत्तेदार सब्ज़ियाँ',
    tags: [],
  },
  'taste.astringent': {
    en: 'Astringent – moong, masoor, pomegranate',
    hi: 'कसैला – मूंग, मसूर, अनार',
    tags: [],
  },
  'taste.pungent': {
    en: 'Pungent – black pepper, dry ginger, mustard seeds',
    hi: 'तीखा – काली मिर्च, सोंठ, राई',
    tags: [],
  },
  'taste.allSix': {
    en: 'All six tastes in balance, as the season suits',
    hi: 'मौसम के अनुसार छहों रसों का संतुलन',
    tags: [],
  },

  // ── Foods to favour ──
  'food.ghee': {
    en: 'A spoon of ghee with meals',
    hi: 'भोजन के साथ एक चम्मच घी',
    tags: ['ghee', 'dairy'],
  },
  'food.khichdi': {
    en: 'Moong dal khichdi',
    hi: 'मूंग दाल की खिचड़ी',
    tags: [],
  },
  'food.soakedAlmonds': {
    en: 'A few soaked, peeled almonds in the morning',
    hi: 'सुबह कुछ भीगे और छिले हुए बादाम',
    tags: [],
  },
  'food.warmMilk': {
    en: 'Warm milk at bedtime',
    hi: 'रात को सोने से पहले गुनगुना दूध',
    tags: ['dairy'],
  },
  'food.eggs': {
    en: 'Eggs, boiled or lightly cooked',
    hi: 'उबले या हल्के पके अंडे',
    tags: ['egg'],
  },
  'food.meatSoup': {
    en: 'Warm chicken or fish soup or stew',
    hi: 'गरम चिकन या मछली का सूप या स्टू',
    tags: ['nonveg'],
  },
  'food.coconutWater': {
    en: 'Coconut water',
    hi: 'नारियल पानी',
    tags: [],
  },
  'food.lauki': {
    en: 'Lauki (bottle gourd)',
    hi: 'लौकी',
    tags: [],
  },
  'food.cucumber': {
    en: 'Cucumber',
    hi: 'खीरा',
    tags: [],
  },
  'food.moong': {
    en: 'Moong dal',
    hi: 'मूंग दाल',
    tags: [],
  },
  'food.fennel': {
    en: 'Fennel (saunf) after meals',
    hi: 'भोजन के बाद सौंफ',
    tags: [],
  },
  'food.millets': {
    en: 'Millets: jowar, bajra, ragi',
    hi: 'मोटा अनाज: ज्वार, बाजरा, रागी',
    tags: [],
  },
  'food.greens': {
    en: 'Leafy greens and lightly cooked vegetables',
    hi: 'हरी पत्तेदार सब्ज़ियाँ और हल्की पकी सब्ज़ियाँ',
    tags: [],
  },
  'food.gingerTurmeric': {
    en: 'Dry ginger (saunth) and turmeric in food or warm water',
    hi: 'खाने में या गुनगुने पानी में सोंठ और हल्दी',
    tags: [],
  },
  'food.garlicOnion': {
    en: 'Garlic and onion in cooking',
    hi: 'खाना बनाने में लहसुन और प्याज़',
    tags: ['onionGarlic'],
  },
  'food.leanNonveg': {
    en: 'Grilled or curried fish or chicken (not fried)',
    hi: 'ग्रिल की हुई या तरी वाली मछली या चिकन (तली हुई नहीं)',
    tags: ['nonveg'],
  },
  'food.wholeGrains': {
    en: 'Whole grains',
    hi: 'साबुत अनाज',
    tags: [],
  },
  'food.seasonalVeg': {
    en: 'Seasonal vegetables and fruits',
    hi: 'मौसमी सब्ज़ियाँ और फल',
    tags: [],
  },
  'food.dalRoti': {
    en: 'Simple dal-roti meals',
    hi: 'सादा दाल-रोटी',
    tags: [],
  },
  'food.mindfulPortions': {
    en: 'Mindful portions: eat slowly and stop before you feel full',
    hi: 'सही मात्रा: धीरे-धीरे खाएँ और पेट पूरा भरने से पहले रुक जाएँ',
    tags: [],
  },

  // ── Foods to limit ──
  'limit.coldSalads': {
    en: 'Cold, raw salads',
    hi: 'ठंडे, कच्चे सलाद',
    tags: [],
  },
  'limit.coffee': {
    en: 'Too much coffee or tea',
    hi: 'ज़्यादा कॉफ़ी या चाय',
    tags: [],
  },
  'limit.fasting': {
    en: 'Long fasts and skipped meals',
    hi: 'लंबे उपवास और खाना छोड़ना',
    tags: [],
  },
  'limit.redChilli': {
    en: 'Red chilli and very spicy food',
    hi: 'लाल मिर्च और बहुत तीखा खाना',
    tags: [],
  },
  'limit.sourPickles': {
    en: 'Sour pickles',
    hi: 'खट्टे अचार',
    tags: ['salt'],
  },
  'limit.fried': {
    en: 'Fried food',
    hi: 'तला हुआ खाना',
    tags: [],
  },
  'limit.alcohol': {
    en: 'Alcohol',
    hi: 'शराब',
    tags: [],
  },
  'limit.sugar': {
    en: 'Sugar and sweets',
    hi: 'चीनी और मिठाई',
    tags: ['sweet'],
  },
  'limit.maida': {
    en: 'Maida (refined flour) – white bread, biscuits, naan',
    hi: 'मैदा – सफ़ेद ब्रेड, बिस्किट, नान',
    tags: [],
  },
  'limit.curdNight': {
    en: 'Curd at night',
    hi: 'रात में दही',
    tags: ['dairy'],
  },
  'limit.processed': {
    en: 'Packaged and processed snacks',
    hi: 'पैकेट वाले और प्रोसेस्ड स्नैक्स',
    tags: [],
  },
  'limit.lateHeavyDinner': {
    en: 'Late, heavy dinners',
    hi: 'देर रात भारी भोजन',
    tags: [],
  },

  // ── Vihara (exercise) ──
  'vihara.strength3x': {
    en: 'Gentle strength training, 3 times a week',
    hi: 'हफ़्ते में 3 बार हल्की स्ट्रेंथ ट्रेनिंग',
    tags: [],
  },
  'vihara.groundingYoga': {
    en: 'Slow, calming yoga — mountain pose, tree pose, child pose (Tadasana, Vrikshasana, Balasana)',
    hi: 'धीमा, मन को शांत करने वाला योग (जैसे ताड़ासन, वृक्षासन, बालासन)',
    tags: [],
  },
  'vihara.nadiShodhana': {
    en: 'Alternate-nostril breathing (Anulom-Vilom / Nadi Shodhana), 5–10 minutes',
    hi: 'नाड़ी शोधन (अनुलोम-विलोम) प्राणायाम, 5–10 मिनट',
    tags: [],
  },
  'vihara.swimming': {
    en: 'Swimming',
    hi: 'तैराकी',
    tags: [],
  },
  'vihara.eveningWalk': {
    en: 'Evening walks',
    hi: 'शाम की सैर',
    tags: [],
  },
  'vihara.shitali': {
    en: 'Shitali pranayama (cooling breath)',
    hi: 'शीतली प्राणायाम',
    tags: [],
  },
  'vihara.briskCardio': {
    en: 'Brisk walking, cycling or other cardio, 4–5 times a week',
    hi: 'तेज़ चलना, साइकिल चलाना या दूसरा कार्डियो, हफ़्ते में 4–5 बार',
    tags: [],
  },
  'vihara.hiit': {
    en: 'Short high-intensity interval sessions (HIIT)',
    hi: 'कम समय के तेज़ इंटरवल वर्कआउट (HIIT)',
    tags: ['highIntensity'],
  },
  'vihara.suryaNamaskar': {
    en: 'Sun salutation (Surya Namaskar)',
    hi: 'सूर्य नमस्कार',
    tags: [],
  },
  // Vigorous breathing; kept off for red flags (BP, heart, pregnancy) and age ≥ 65.
  'vihara.kapalbhati': {
    en: 'Fast belly breathing (Kapalbhati)',
    hi: 'कपालभाति (तेज़ी से साँस बाहर छोड़ना)',
    tags: ['highIntensity'],
  },
  'vihara.strength2x': {
    en: 'Strength training, 2–3 times a week',
    hi: 'हफ़्ते में 2–3 बार स्ट्रेंथ ट्रेनिंग',
    tags: [],
  },
  'vihara.cardio2x': {
    en: 'Cardio (walking, cycling, swimming), 2–3 times a week',
    hi: 'हफ़्ते में 2–3 बार कार्डियो (चलना, साइकिल, तैराकी)',
    tags: [],
  },
  'vihara.mobility': {
    en: 'Daily stretching and mobility, about 10 minutes',
    hi: 'रोज़ लगभग 10 मिनट स्ट्रेचिंग और मोबिलिटी',
    tags: [],
  },
  // Timing / precaution notes per dosha (always added to vihara)
  'vihara.note.vata': {
    en: 'Exercise at a steady pace and stop before you feel exhausted',
    hi: 'एक जैसी गति से व्यायाम करें और थकान होने से पहले रुक जाएँ',
    tags: [],
  },
  'vihara.note.pitta': {
    en: 'Avoid exercising in the midday heat; prefer early morning or evening',
    hi: 'दोपहर की गर्मी में व्यायाम न करें; सुबह जल्दी या शाम को करें',
    tags: [],
  },
  'vihara.note.kapha': {
    en: 'The best time to exercise is the morning, between 6 and 10 AM',
    hi: 'व्यायाम का सबसे अच्छा समय सुबह 6 से 10 बजे के बीच है',
    tags: [],
  },
  'vihara.note.sama': {
    en: 'Warm up before and cool down after every session',
    hi: 'हर बार व्यायाम से पहले वार्म-अप और बाद में कूल-डाउन करें',
    tags: [],
  },

  // ── Dinacharya (daily routine) ──
  'dina.fixedMeals': {
    en: 'Eat your meals at fixed times every day',
    hi: 'रोज़ तय समय पर भोजन करें',
    tags: [],
  },
  'dina.sleepBy1030': {
    en: 'Go to sleep before 10:30 PM',
    hi: 'रात 10:30 बजे से पहले सो जाएँ',
    tags: [],
  },
  'dina.abhyanga': {
    en: 'Warm oil massage (Abhyanga) before your bath',
    hi: 'नहाने से पहले गुनगुने तेल से मालिश (अभ्यंग)',
    tags: [],
  },
  'dina.noSkipLunch': {
    en: 'Never skip lunch; make it the main meal of the day',
    hi: 'दोपहर का खाना कभी न छोड़ें; इसे दिन का मुख्य भोजन बनाएँ',
    tags: [],
  },
  'dina.coolingWater': {
    en: 'Sip cooling herbal water, e.g. water with soaked coriander seeds or fennel',
    hi: 'ठंडक देने वाला पानी पिएँ, जैसे भीगे धनिये के बीज या सौंफ का पानी',
    tags: [],
  },
  'dina.screenOff': {
    en: 'Switch off screens early in the evening',
    hi: 'शाम को मोबाइल और टीवी जल्दी बंद कर दें',
    tags: [],
  },
  'dina.wakeBefore6': {
    en: 'Wake up before 6 AM',
    hi: 'सुबह 6 बजे से पहले उठें',
    tags: [],
  },
  'dina.noDayNap': {
    en: 'Avoid sleeping during the day',
    hi: 'दिन में सोने से बचें',
    tags: [],
  },
  'dina.earlyDinner': {
    en: 'Have an early, light dinner',
    hi: 'रात का खाना जल्दी और हल्का लें',
    tags: [],
  },
  'dina.consistentSleep': {
    en: 'Keep the same sleep and wake-up times every day',
    hi: 'रोज़ सोने और उठने का समय एक जैसा रखें',
    tags: [],
  },
  'dina.warmWaterMorning': {
    en: 'Drink a glass of warm water in the morning',
    hi: 'सुबह एक गिलास गुनगुना पानी पिएँ',
    tags: [],
  },

  // ── Notes ──
  'note.closing': {
    en: 'Discuss with a Vaidya before starting any medicine.',
    hi: 'कोई भी दवा शुरू करने से पहले वैद्य से सलाह लें।',
    tags: [],
  },
  'note.diabetes': {
    en: 'Because you have diabetes, sweet foods and ghee have been left out of this plan. Ask your doctor or Vaidya what suits you.',
    hi: 'आपको डायबिटीज़ है, इसलिए इस योजना से मीठी चीज़ें और घी हटा दिए गए हैं। आपके लिए क्या ठीक है, यह अपने डॉक्टर या वैद्य से पूछें।',
    tags: [],
  },
  'note.highBp': {
    en: 'Because you have high blood pressure, salty items have been left out. Keep salt, pickles and papad low.',
    hi: 'आपको हाई बीपी है, इसलिए नमकीन चीज़ें हटा दी गई हैं। नमक, अचार और पापड़ कम रखें।',
    tags: [],
  },
  'note.recomposition': {
    en: 'Your BMI is 25 or more, so your target stays at maintenance calories. Build muscle with strength training while slowly losing fat (recomposition).',
    hi: 'आपका BMI 25 या उससे ज़्यादा है, इसलिए आपका लक्ष्य रोज़ की सामान्य कैलोरी पर ही रखा गया है। स्ट्रेंथ ट्रेनिंग से मांसपेशियाँ बनाएँ और धीरे-धीरे चर्बी घटाएँ।',
    tags: [],
  },
  'note.blocked.pregnancy': {
    en: 'A calorie deficit is not advised during pregnancy or breastfeeding. Your target is set to maintenance.',
    hi: 'गर्भावस्था या स्तनपान के दौरान कैलोरी कम करने की सलाह नहीं दी जाती। आपका लक्ष्य सामान्य कैलोरी पर रखा गया है।',
    tags: [],
  },
  'note.blocked.condition': {
    en: 'Because of your health condition, please cut calories only on your doctor’s advice. Your target is set to maintenance.',
    hi: 'आपकी स्वास्थ्य स्थिति के कारण कैलोरी केवल डॉक्टर की सलाह से ही कम करें। आपका लक्ष्य सामान्य कैलोरी पर रखा गया है।',
    tags: [],
  },
  'note.blocked.underweight': {
    en: 'Your BMI is below 18.5, so a calorie deficit is not advised. Your target is set to maintenance.',
    hi: 'आपका BMI 18.5 से कम है, इसलिए कैलोरी कम करने की सलाह नहीं दी जाती। आपका लक्ष्य सामान्य कैलोरी पर रखा गया है।',
    tags: [],
  },
  'note.blocked.redFlag': {
    en: 'Please see a doctor about the health flags above before cutting calories. Your target is set to maintenance.',
    hi: 'कैलोरी कम करने से पहले ऊपर बताए गए स्वास्थ्य संकेतों के बारे में डॉक्टर से मिलें। आपका लक्ष्य सामान्य कैलोरी पर रखा गया है।',
    tags: [],
  },
  'note.age65': {
    en: 'As you are 65 or older, choose low-impact exercise and check with your doctor before starting a new routine.',
    hi: '65 वर्ष या उससे अधिक उम्र में हल्का व्यायाम चुनें और नई दिनचर्या शुरू करने से पहले डॉक्टर से सलाह लें।',
    tags: [],
  },
  'note.thinFat': {
    en: 'Your weight looks normal, but your estimated body fat is high ("thin-fat"). Strength training and protein-rich meals help more than eating less.',
    hi: 'आपका वज़न सामान्य दिखता है, पर अनुमानित बॉडी फ़ैट ज़्यादा है ("थिन-फ़ैट")। कम खाने से ज़्यादा फ़ायदा स्ट्रेंथ ट्रेनिंग और प्रोटीन वाले भोजन से होगा।',
    tags: [],
  },
  'note.bfEstimate': {
    en: 'Body fat is estimated from BMI and age. In Indians this usually reads 3–6 points low.',
    hi: 'बॉडी फ़ैट का अनुमान BMI और उम्र से लगाया गया है। भारतीयों में यह आमतौर पर 3–6 अंक कम आता है।',
    tags: [],
  },
}

/** Per-focus-dosha recommendation profiles. */
export const PROFILES = {
  vata: {
    tastes: ['taste.sweet', 'taste.sour', 'taste.salty'],
    favour: ['ahara.vata', 'food.ghee', 'food.khichdi', 'food.soakedAlmonds', 'food.warmMilk', 'food.eggs', 'food.meatSoup'],
    limit: ['limit.coldSalads', 'limit.coffee', 'limit.fasting'],
    vihara: ['vihara.strength3x', 'vihara.groundingYoga', 'vihara.nadiShodhana'],
    dinacharya: ['dina.fixedMeals', 'dina.sleepBy1030', 'dina.abhyanga'],
    notes: ['vihara.note.vata'],
  },
  pitta: {
    tastes: ['taste.sweet', 'taste.bitter', 'taste.astringent'],
    favour: ['ahara.pitta', 'food.coconutWater', 'food.lauki', 'food.cucumber', 'food.moong', 'food.fennel'],
    limit: ['limit.redChilli', 'limit.sourPickles', 'limit.fried', 'limit.alcohol'],
    vihara: ['vihara.swimming', 'vihara.eveningWalk', 'vihara.shitali'],
    dinacharya: ['dina.noSkipLunch', 'dina.coolingWater', 'dina.screenOff'],
    notes: ['vihara.note.pitta'],
  },
  kapha: {
    tastes: ['taste.pungent', 'taste.bitter', 'taste.astringent'],
    favour: ['ahara.kapha', 'food.millets', 'food.greens', 'food.gingerTurmeric', 'food.garlicOnion', 'food.leanNonveg'],
    limit: ['limit.sugar', 'limit.maida', 'limit.curdNight', 'limit.fried'],
    vihara: ['vihara.briskCardio', 'vihara.hiit', 'vihara.suryaNamaskar', 'vihara.kapalbhati'],
    dinacharya: ['dina.wakeBefore6', 'dina.noDayNap', 'dina.earlyDinner'],
    notes: ['vihara.note.kapha'],
  },
  sama: {
    tastes: ['taste.allSix'],
    favour: ['ahara.sama', 'food.wholeGrains', 'food.seasonalVeg', 'food.dalRoti', 'food.mindfulPortions'],
    limit: ['limit.processed', 'limit.lateHeavyDinner'],
    vihara: ['vihara.strength2x', 'vihara.cardio2x', 'vihara.mobility'],
    dinacharya: ['dina.consistentSleep', 'dina.warmWaterMorning'],
    notes: ['vihara.note.sama'],
  },
}

/** Exercise lists that override the dosha profile for karshya / sthulata bodies. */
export const SHARIRA_VIHARA = {
  karshya: ['vihara.strength3x', 'vihara.groundingYoga', 'vihara.nadiShodhana'],
  sthulata: ['vihara.briskCardio', 'vihara.hiit', 'vihara.suryaNamaskar'],
}

export const COMMON = { closing: 'note.closing' }

/** Note ids used by the engine and UI (all exist in ITEMS). */
export const NOTES = {
  diabetes: 'note.diabetes',
  highBp: 'note.highBp',
  recomposition: 'note.recomposition',
  age65: 'note.age65',
  thinFat: 'note.thinFat',
  bfEstimate: 'note.bfEstimate',
  blocked: {
    pregnancy: 'note.blocked.pregnancy',
    condition: 'note.blocked.condition',
    underweight: 'note.blocked.underweight',
    redFlag: 'note.blocked.redFlag',
  },
}
