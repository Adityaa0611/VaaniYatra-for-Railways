export interface IndianLanguageInfo {
  code: string
  name: string
  nativeName: string
  whisperCode?: string
  ttsFallbackCodes: string[]
  scriptHint: string
}

export const INDIAN_LANGUAGES: IndianLanguageInfo[] = [
  { code: 'auto', name: 'Auto-Detect Voice', nativeName: 'Auto (All 22 + EN)', ttsFallbackCodes: ['hi-IN', 'en-IN'], scriptHint: 'Match the user spoken language' },
  { code: 'en-IN', name: 'English (India)', nativeName: 'English', whisperCode: 'en', ttsFallbackCodes: ['en-IN', 'en-GB', 'en-US'], scriptHint: 'Indian English' },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', whisperCode: 'hi', ttsFallbackCodes: ['hi-IN'], scriptHint: 'Hindi in Devanagari script' },
  { code: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা', whisperCode: 'bn', ttsFallbackCodes: ['bn-IN', 'bn-BD'], scriptHint: 'Bengali in Bengali script' },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', whisperCode: 'te', ttsFallbackCodes: ['te-IN'], scriptHint: 'Telugu in Telugu script' },
  { code: 'mr-IN', name: 'Marathi', nativeName: 'मराठी', whisperCode: 'mr', ttsFallbackCodes: ['mr-IN', 'hi-IN'], scriptHint: 'Marathi in Devanagari script' },
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', whisperCode: 'ta', ttsFallbackCodes: ['ta-IN'], scriptHint: 'Tamil in Tamil script' },
  { code: 'ur-IN', name: 'Urdu', nativeName: 'اردو', whisperCode: 'ur', ttsFallbackCodes: ['ur-IN', 'ur-PK', 'hi-IN'], scriptHint: 'Urdu in Perso-Arabic script' },
  { code: 'gu-IN', name: 'Gujarati', nativeName: 'ગુજરાતી', whisperCode: 'gu', ttsFallbackCodes: ['gu-IN', 'hi-IN'], scriptHint: 'Gujarati in Gujarati script' },
  { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', whisperCode: 'kn', ttsFallbackCodes: ['kn-IN'], scriptHint: 'Kannada in Kannada script' },
  { code: 'ml-IN', name: 'Malayalam', nativeName: 'മലയാളം', whisperCode: 'ml', ttsFallbackCodes: ['ml-IN'], scriptHint: 'Malayalam in Malayalam script' },
  { code: 'or-IN', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', ttsFallbackCodes: ['or-IN', 'hi-IN'], scriptHint: 'Odia in Odia script' },
  { code: 'pa-IN', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', whisperCode: 'pa', ttsFallbackCodes: ['pa-IN', 'hi-IN'], scriptHint: 'Punjabi in Gurmukhi script' },
  { code: 'as-IN', name: 'Assamese', nativeName: 'অসমীয়া', whisperCode: 'as', ttsFallbackCodes: ['as-IN', 'bn-IN', 'hi-IN'], scriptHint: 'Assamese in Assamese/Bengali script' },
  { code: 'mai-IN', name: 'Maithili', nativeName: 'मैथिली', ttsFallbackCodes: ['mai-IN', 'hi-IN'], scriptHint: 'Maithili in Devanagari script' },
  { code: 'sat-IN', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', ttsFallbackCodes: ['sat-IN', 'hi-IN', 'bn-IN'], scriptHint: 'Santali in Ol Chiki script (or Devanagari)' },
  { code: 'ks-IN', name: 'Kashmiri', nativeName: 'کٲشُر / कॉशुर', ttsFallbackCodes: ['ks-IN', 'ur-IN', 'hi-IN'], scriptHint: 'Kashmiri' },
  { code: 'ne-IN', name: 'Nepali', nativeName: 'नेपाली', whisperCode: 'ne', ttsFallbackCodes: ['ne-NP', 'ne-IN', 'hi-IN'], scriptHint: 'Nepali in Devanagari script' },
  { code: 'kok-IN', name: 'Konkani', nativeName: 'कोंकणी', ttsFallbackCodes: ['kok-IN', 'mr-IN', 'hi-IN'], scriptHint: 'Konkani in Devanagari script' },
  { code: 'sd-IN', name: 'Sindhi', nativeName: 'سنڌي / सिन्धी', whisperCode: 'sd', ttsFallbackCodes: ['sd-IN', 'hi-IN', 'ur-IN'], scriptHint: 'Sindhi' },
  { code: 'doi-IN', name: 'Dogri', nativeName: 'डोगरी', ttsFallbackCodes: ['doi-IN', 'hi-IN'], scriptHint: 'Dogri in Devanagari script' },
  { code: 'mni-IN', name: 'Manipuri', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', ttsFallbackCodes: ['mni-IN', 'bn-IN', 'hi-IN'], scriptHint: 'Manipuri (Meitei)' },
  { code: 'brx-IN', name: 'Bodo', nativeName: 'बड़ो', ttsFallbackCodes: ['brx-IN', 'hi-IN'], scriptHint: 'Bodo in Devanagari script' },
  { code: 'sa-IN', name: 'Sanskrit', nativeName: 'संस्कृतम्', whisperCode: 'sa', ttsFallbackCodes: ['sa-IN', 'hi-IN'], scriptHint: 'Sanskrit in Devanagari script' },
]

export const LANGUAGE_MAP: Record<string, IndianLanguageInfo> = Object.fromEntries(
  INDIAN_LANGUAGES.map((l) => [l.code, l]),
)

export function getLanguageInfo(code: string): IndianLanguageInfo {
  return LANGUAGE_MAP[code] || LANGUAGE_MAP['auto']
}

const WHISPER_NAME_TO_CODE: Record<string, string> = {
  english: 'en-IN',
  hindi: 'hi-IN',
  bengali: 'bn-IN',
  bangla: 'bn-IN',
  telugu: 'te-IN',
  marathi: 'mr-IN',
  tamil: 'ta-IN',
  urdu: 'ur-IN',
  gujarati: 'gu-IN',
  kannada: 'kn-IN',
  malayalam: 'ml-IN',
  odia: 'or-IN',
  oriya: 'or-IN',
  punjabi: 'pa-IN',
  panjabi: 'pa-IN',
  assamese: 'as-IN',
  maithili: 'mai-IN',
  santali: 'sat-IN',
  kashmiri: 'ks-IN',
  nepali: 'ne-IN',
  konkani: 'kok-IN',
  sindhi: 'sd-IN',
  dogri: 'doi-IN',
  manipuri: 'mni-IN',
  bodo: 'brx-IN',
  sanskrit: 'sa-IN',
}

export function mapWhisperLanguageNameToCode(name: unknown): string | null {
  if (typeof name !== 'string') return null
  const key = name.trim().toLowerCase()
  if (WHISPER_NAME_TO_CODE[key]) return WHISPER_NAME_TO_CODE[key]
  if (LANGUAGE_MAP[name.trim()]) return name.trim()
  return null
}

const SCRIPT_DETECTORS: Array<[RegExp, string]> = [
  [/[\u0B80-\u0BFF]/, 'ta-IN'], // Tamil
  [/[\u0C00-\u0C7F]/, 'te-IN'], // Telugu
  [/[\u0C80-\u0CFF]/, 'kn-IN'], // Kannada
  [/[\u0D00-\u0D7F]/, 'ml-IN'], // Malayalam
  [/[\u0A80-\u0AFF]/, 'gu-IN'], // Gujarati
  [/[\u0A00-\u0A7F]/, 'pa-IN'], // Gurmukhi (Punjabi)
  [/[\u0B00-\u0B7F]/, 'or-IN'], // Odia
  [/[\u0980-\u09FF]/, 'bn-IN'], // Bengali / Assamese
  [/[\u0600-\u06FF]/, 'ur-IN'], // Urdu / Kashmiri / Sindhi
  [/[\u1C50-\u1C7F]/, 'sat-IN'], // Ol Chiki (Santali)
  [/[\uABC0-\uABFF]/, 'mni-IN'], // Meitei Mayek (Manipuri)
  [/[\u0900-\u097F]/, 'hi-IN'], // Devanagari (Hindi / Marathi / etc.)
]

export const EXPECTED_SCRIPT_BY_CODE: Record<string, RegExp> = {
  'hi-IN': /[\u0900-\u097F]/,
  'mr-IN': /[\u0900-\u097F]/,
  'ne-IN': /[\u0900-\u097F]/,
  'kok-IN': /[\u0900-\u097F]/,
  'mai-IN': /[\u0900-\u097F]/,
  'doi-IN': /[\u0900-\u097F]/,
  'brx-IN': /[\u0900-\u097F]/,
  'sa-IN': /[\u0900-\u097F]/,
  'bn-IN': /[\u0980-\u09FF]/,
  'as-IN': /[\u0980-\u09FF]/,
  'ta-IN': /[\u0B80-\u0BFF]/,
  'te-IN': /[\u0C00-\u0C7F]/,
  'kn-IN': /[\u0C80-\u0CFF]/,
  'ml-IN': /[\u0D00-\u0D7F]/,
  'gu-IN': /[\u0A80-\u0AFF]/,
  'pa-IN': /[\u0A00-\u0A7F]/,
  'or-IN': /[\u0B00-\u0B7F]/,
  'ur-IN': /[\u0600-\u06FF]/,
}

export function detectLanguageFromText(text: string, preferredCode: string): string {
  if (preferredCode && preferredCode !== 'auto') return preferredCode
  for (const [regex, code] of SCRIPT_DETECTORS) {
    if (regex.test(text)) return code
  }
  // Hinglish / Romanized Hindi heuristic
  if (
    /\b(mujhe|muze|jaana|jana|chahiye|chahie|batao|bataiye|kitne|kitna|kahan|kaha|kab|kal|aaj|parso|hazaar|hazar|rupaye|rupay|se|tak|hai|hain|karo|yatra|yatri|subah|shaam|raat|dopahar|ek|do|teen|chaar|paanch|baje|gaadi|gadi)\b/i.test(
      text,
    )
  ) {
    return 'hi-IN'
  }
  return 'en-IN'
}

export const QUICK_SLOT_QUESTIONS: Record<
  string,
  Record<'origin' | 'destination' | 'date' | 'travelClass' | 'passengerCount', string>
> = {
  'en-IN': {
    origin: 'Which city or station are you travelling from?',
    destination: 'Where would you like to travel to?',
    date: 'Which date do you want to travel — today, tomorrow, or a specific date?',
    travelClass: 'Which coach class do you prefer — Sleeper, 3AC, 2AC, or any class?',
    passengerCount: 'How many passengers are travelling?',
  },
  'hi-IN': {
    origin: 'आप किस स्टेशन या शहर से यात्रा शुरू कर रहे हैं?',
    destination: 'आप कहाँ जाना चाहते हैं?',
    date: 'आप किस तारीख को यात्रा करना चाहते हैं — आज, कल या कोई विशेष तारीख?',
    travelClass: 'आप कौन सा कोच क्लास पसंद करेंगे — स्लीपर, 3AC, 2AC, या कोई भी?',
    passengerCount: 'कुल कितने यात्री यात्रा कर रहे हैं?',
  },
  'bn-IN': {
    origin: 'আপনি কোন স্টেশন বা শহর থেকে যাত্রা শুরু করবেন?',
    destination: 'আপনি কোথায় যেতে চান?',
    date: 'আপনি কোন তারিখে ভ্রমণ করতে চান — আজ, কাল নাকি অন্য কোনো তারিখ?',
    travelClass: 'আপনি কোন কোচ ক্লাস পছন্দ করেন — স্লিপার, 3AC, 2AC, নাকি যেকোনো ক্লাস?',
    passengerCount: 'মোট কতজন যাত্রী ভ্রমণ করবেন?',
  },
  'te-IN': {
    origin: 'మీరు ఏ స్టేషన్ లేదా నగరం నుండి ప్రయాణం ప్రారంభించాలనుకుంటున్నారు?',
    destination: 'మీరు ఎక్కడికి వెళ్లాలనుకుంటున్నారు?',
    date: 'మీరు ఏ తేదీన ప్రయాణించాలనుకుంటున్నారు — ఈరోజు, రేపు లేదా మరేదైనా తేదీ?',
    travelClass: 'మీరు ఏ కోచ్ క్లాస్ ఇష్టపడతారు — స్లీపర్, 3AC, 2AC, లేదా ఏదైనా క్లాస్?',
    passengerCount: 'మొత్తం ఎంతమంది ప్రయాణికులు ప్రయాణిస్తున్నారు?',
  },
  'ta-IN': {
    origin: 'நீங்கள் எந்த ரயில் நிலையம் அல்லது நகரத்திலிருந்து புறப்படுகிறீர்கள்?',
    destination: 'நீங்கள் எங்கு செல்ல விரும்புகிறீர்கள்?',
    date: 'எந்தத் தேதியில் பயணம் செய்ய விரும்புகிறீர்கள் — இன்று, நாளை அல்லது வேறு தேதியா?',
    travelClass: 'எந்த வகுப்பு வேண்டும் — ஸ்லீப்பர், 3AC, 2AC, அல்லது எந்த வகுப்பும் சரியா?',
    passengerCount: 'மொத்தம் எத்தனை பயணிகள் பயணம் செய்கிறார்கள்?',
  },
  'mr-IN': {
    origin: 'तुम्ही कोणत्या स्थानकावरून किंवा शहरातून प्रवास सुरू करणार आहात?',
    destination: 'तुम्हाला कुठे जायचे आहे?',
    date: 'तुम्हाला कोणत्या तारखेला प्रवास करायचा आहे — आज, उद्या की दुसरी तारीख?',
    travelClass: 'तुम्हाला कोणता कोच क्लास हवा आहे — स्लीपर, 3AC, 2AC, की कोणताही चालेल?',
    passengerCount: 'एकूण किती प्रवासी प्रवास करणार आहेत?',
  },
  'gu-IN': {
    origin: 'તમે કયા સ્ટેશન અથવા શહેરથી મુસાફરી શરૂ કરવા માંગો છો?',
    destination: 'તમે ક્યાં જવા માંગો છો?',
    date: 'તમે કઈ તારીખે મુસાફરી કરવા માંગો છો — આજે, કાલે કે બીજી કોઈ તારીખ?',
    travelClass: 'તમે કયો કોચ ક્લાસ પસંદ કરો છો — સ્લીપર, 3AC, 2AC, કે કોઈ પણ?',
    passengerCount: 'કુલ કેટલા મુસાફરો મુસાફરી કરી રહ્યા છે?',
  },
  'kn-IN': {
    origin: 'ನೀವು ಯಾವ ನಿಲ್ದಾಣ ಅಥವಾ ನಗರದಿಂದ ಪ್ರಯಾಣವನ್ನು ಪ್ರಾರಂಭಿಸುತ್ತೀರಿ?',
    destination: 'ನೀವು ಎಲ್ಲಿಗೆ ಪ್ರಯಾಣಿಸಲು ಬಯಸುತ್ತೀರಿ?',
    date: 'ನೀವು ಯಾವ ದಿನಾಂಕದಂದು ಪ್ರಯಾಣಿಸಲು ಬಯಸುತ್ತೀರಿ — ಇಂದು, ನಾಳೆ ಅಥವಾ ಬೇರೆ ದಿನಾಂಕ?',
    travelClass: 'ನೀವು ಯಾವ ಕೋಚ್ ವರ್ಗವನ್ನು ಬಯಸುತ್ತೀರಿ — ಸ್ಲೀಪರ್, 3AC, 2AC, ಅಥವಾ ಯಾವುದಾದರೂ?',
    passengerCount: 'ಒಟ್ಟು ಎಷ್ಟು ಪ್ರಯಾಣಿಕರು ಪ್ರಯಾಣಿಸುತ್ತಿದ್ದಾರೆ?',
  },
  'ml-IN': {
    origin: 'നിങ്ങൾ ഏത് സ്റ്റേഷനിൽ നിന്നോ നഗരത്തിൽ നിന്നോ ആണ് യാത്ര തിരിക്കുന്നത്?',
    destination: 'നിങ്ങൾക്ക് എവിടേക്കാണ് പോകേണ്ടത്?',
    date: 'ഏത് തീയതിയിലാണ് യാത്ര ചെയ്യേണ്ടത് — ഇന്ന്, നാളെ അതോ മറ്റേതെങ്കിലും തീയതിയോ?',
    travelClass: 'ഏത് കോച്ച് ക്ലാസ് ആണ് വേണ്ടത് — സ്ലീപ്പർ, 3AC, 2AC, അതോ ഏതെങ്കിലും മതിയോ?',
    passengerCount: 'ആകെ എത്ര യാത്രക്കാർ ഉണ്ട്?',
  },
  'pa-IN': {
    origin: 'ਤੁਸੀਂ ਕਿਸ ਸਟੇਸ਼ਨ ਜਾਂ ਸ਼ਹਿਰ ਤੋਂ ਯਾਤਰਾ ਸ਼ੁਰੂ ਕਰ ਰਹੇ ਹੋ?',
    destination: 'ਤੁਸੀਂ ਕਿੱਥੇ ਜਾਣਾ ਚਾਹੁੰਦੇ ਹੋ?',
    date: 'ਤੁਸੀਂ ਕਿਸ ਤਾਰੀਖ਼ ਨੂੰ ਯਾਤਰਾ ਕਰਨਾ ਚਾਹੁੰਦੇ ਹੋ — ਅੱਜ, ਕੱਲ੍ਹ ਜਾਂ ਕੋਈ ਹੋਰ ਤਾਰੀਖ਼?',
    travelClass: 'ਤੁਸੀਂ ਕਿਹੜੀ ਕੋਚ ਕਲਾਸ ਪਸੰਦ ਕਰਦੇ ਹੋ — ਸਲੀਪਰ, 3AC, 2AC, ਜਾਂ ਕੋਈ ਵੀ?',
    passengerCount: 'ਕੁੱਲ ਕਿੰਨੇ ਯਾਤਰੀ ਸਫ਼ਰ ਕਰ ਰਹੇ ਹਨ?',
  },
  'or-IN': {
    origin: 'ଆପଣ କେଉଁ ଷ୍ଟେସନ କିମ୍ବା ସହରରୁ ଯାତ୍ରା ଆରମ୍ଭ କରିବେ?',
    destination: 'ଆପଣ କେଉଁଠାକୁ ଯିବାକୁ ଚାହୁଁଛନ୍ତି?',
    date: 'ଆପଣ କେଉଁ ତାରିଖରେ ଯାତ୍ରା କରିବାକୁ ଚାହୁଁଛନ୍ତି — ଆଜି, କାଲି କିମ୍ବା ଅନ୍ୟ କୌଣସି ତାରିଖ?',
    travelClass: 'ଆପଣ କେଉଁ କୋଚ୍ ଶ୍ରେଣୀ ପସନ୍ଦ କରନ୍ତି — ସ୍ଲିପର, 3AC, 2AC, ନା ଯେକୌଣସି?',
    passengerCount: 'ମୋଟ କେତେଜଣ ଯାତ୍ରୀ ଯାତ୍ରା କରୁଛନ୍ତି?',
  },
  'ur-IN': {
    origin: 'آپ کس اسٹیشن یا شہر سے سفر شروع کر رہے ہیں؟',
    destination: 'آپ کہاں جانا چاہتے ہیں؟',
    date: 'آپ کس تاریخ کو سفر کرنا چاہتے ہیں — آج، کل یا کوئی خاص تاریخ؟',
    travelClass: 'آپ کون سا کوچ کلاس پسند کریں گے — سلیپر، 3AC، 2AC، یا کوئی بھی؟',
    passengerCount: 'کل کتنے مسافر سفر کر رہے ہیں؟',
  },
  'as-IN': {
    origin: 'আপুনি কোনখন ষ্টেচন বা চহৰৰ পৰা যাত্ৰা আৰম্ভ কৰিব?',
    destination: 'আপুনি ক’লৈ যাব বিচাৰে?',
    date: 'আপুনি কোন তাৰিখে যাত্ৰা কৰিব বিচাৰে — আজি, কালি নে আন কোনো তাৰিখ?',
    travelClass: 'আপুনি কোনটো কোচ শ্ৰেণী পচন্দ কৰে — শ্লীপাৰ, 3AC, 2AC, নে যিকোনো?',
    passengerCount: 'মুঠ কিমানজন যাত্ৰীয়ে যাত্ৰা কৰিব?',
  },
}
