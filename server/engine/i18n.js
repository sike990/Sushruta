// Everything Sushruta says to a patient, in Hindi, English, Tamil, Bengali and Marathi.
// Native scripts are used so the browser's Indian voices pronounce them properly.

export const LANGS = {
  hi: { name: 'हिन्दी', speech: 'hi-IN' },
  en: { name: 'English', speech: 'en-IN' },
  ta: { name: 'தமிழ்', speech: 'ta-IN' },
  bn: { name: 'বাংলা', speech: 'bn-IN' },
  mr: { name: 'मराठी', speech: 'mr-IN' },
};

const P = {
  greet: {
    hi: 'नमस्ते, मैं सुश्रुत हूँ। आपको क्या तकलीफ़ है? माइक दबाकर बताइए।',
    en: 'Namaste, I am Sushruta. What problem are you facing? Press the mic and tell me.',
    ta: 'வணக்கம், நான் சுஷ்ருதா. உங்களுக்கு என்ன பிரச்சனை? மைக்கை அழுத்தி சொல்லுங்கள்.',
    bn: 'নমস্কার, আমি সুশ্রুত। আপনার কী সমস্যা হচ্ছে? মাইক চেপে বলুন।',
    mr: 'नमस्कार, मी सुश्रुत. तुम्हाला काय त्रास होत आहे? माइक दाबून सांगा.',
  },
  complaint_simple: {
    hi: 'बस इतना बताइए कि क्या तकलीफ़ है, जैसे खांसी, बुखार या दर्द।',
    en: 'Just tell me the main problem, like cough, fever or pain.',
    ta: 'முக்கிய பிரச்சனையை மட்டும் சொல்லுங்கள், இருமல், காய்ச்சல் அல்லது வலி போல.',
    bn: 'শুধু মূল সমস্যাটা বলুন, যেমন কাশি, জ্বর বা ব্যথা।',
    mr: 'फक्त मुख्य त्रास सांगा, जसे खोकला, ताप किंवा दुखणे.',
  },
  duration: {
    hi: 'यह तकलीफ़ कितने दिनों से है?',
    en: 'How long have you had this problem?',
    ta: 'இந்த பிரச்சனை எத்தனை நாட்களாக இருக்கிறது?',
    bn: 'এই সমস্যা কত দিন ধরে হচ্ছে?',
    mr: 'हा त्रास किती दिवसांपासून आहे?',
  },
  duration_simple: {
    hi: 'बस इतना बताइए, जैसे 3 दिन या 2 हफ्ते।',
    en: 'Just say it like 3 days or 2 weeks.',
    ta: 'ஒரு எண் சொல்லுங்கள், உதாரணமாக 3 நாள் அல்லது 2 வாரம்.',
    bn: 'শুধু বলুন, যেমন ৩ দিন বা ২ সপ্তাহ।',
    mr: 'फक्त सांगा, जसे 3 दिवस किंवा 2 आठवडे.',
  },
  severity: {
    hi: 'तकलीफ़ कितनी है — हल्की, बीच की, या बहुत ज़्यादा?',
    en: 'How bad is it — mild, medium, or severe?',
    ta: 'எவ்வளவு கடுமையாக இருக்கிறது — லேசாக, நடுத்தரமாக, அல்லது மிக அதிகமாக?',
    bn: 'কতটা কষ্ট — অল্প, মাঝারি, না খুব বেশি?',
    mr: 'त्रास किती आहे — थोडा, मध्यम, की खूप जास्त?',
  },
  past: {
    hi: 'क्या आपको पहले से कोई बीमारी है, जैसे शुगर, बीपी, टीबी या दमा?',
    en: 'Do you have any long-term illness, like sugar, BP, TB or asthma?',
    ta: 'உங்களுக்கு சர்க்கரை, பிபி, காசநோய், ஆஸ்துமா போன்ற நீண்டகால நோய் ஏதாவது இருக்கிறதா?',
    bn: 'আপনার কি আগে থেকে কোনো রোগ আছে, যেমন সুগার, প্রেসার, টিবি বা হাঁপানি?',
    mr: 'तुम्हाला आधीपासून काही आजार आहे का, जसे शुगर, बीपी, टीबी किंवा दमा?',
  },
  meds: {
    hi: 'क्या आप अभी कोई दवा ले रहे हैं? हो तो नाम बताइए।',
    en: 'Are you taking any medicine right now? If yes, say its name.',
    ta: 'இப்போது ஏதாவது மருந்து சாப்பிடுகிறீர்களா? இருந்தால் பெயரைச் சொல்லுங்கள்.',
    bn: 'এখন কি কোনো ওষুধ খাচ্ছেন? খেলে নামটা বলুন।',
    mr: 'तुम्ही सध्या काही औषध घेत आहात का? असल्यास नाव सांगा.',
  },
  allergy: {
    hi: 'क्या किसी दवा से आपको एलर्जी है?',
    en: 'Are you allergic to any medicine?',
    ta: 'ஏதாவது மருந்தால் உங்களுக்கு ஒவ்வாமை உண்டா?',
    bn: 'কোনো ওষুধে কি আপনার অ্যালার্জি আছে?',
    mr: 'तुम्हाला कोणत्या औषधाची ॲलर्जी आहे का?',
  },
  age: {
    hi: 'आपकी उम्र कितनी है?',
    en: 'What is your age?',
    ta: 'உங்கள் வயது என்ன?',
    bn: 'আপনার বয়স কত?',
    mr: 'तुमचे वय किती आहे?',
  },
  age_simple: {
    hi: 'बस उम्र बताइए, जैसे 35।',
    en: 'Just say your age in years, like 35.',
    ta: 'வயதை மட்டும் சொல்லுங்கள், உதாரணமாக 35.',
    bn: 'শুধু বয়সটা বলুন, যেমন ৩৫।',
    mr: 'फक्त वय सांगा, जसे 35.',
  },
  confirm: {
    hi: '{x}, सही है?',
    en: '{x}, is that right?',
    ta: '{x}, சரியா?',
    bn: '{x}, ঠিক তো?',
    mr: '{x}, बरोबर आहे का?',
  },
  retry_noise: {
    hi: 'आवाज़ साफ़ नहीं आई। फ़ोन मुँह के पास लाकर दोबारा बोलिए।',
    en: "I couldn't hear clearly. Please hold the phone closer and speak again.",
    ta: 'சரியாக கேட்கவில்லை. போனை அருகில் வைத்து மீண்டும் சொல்லுங்கள்.',
    bn: 'ঠিক শুনতে পাইনি। ফোনটা মুখের কাছে এনে আবার বলুন।',
    mr: 'आवाज स्पष्ट आला नाही. फोन तोंडाजवळ धरून पुन्हा बोला.',
  },
  retry_yesno: {
    hi: 'कृपया हाँ या नहीं में बताइए।',
    en: 'Please say yes or no.',
    ta: 'ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.',
    bn: 'হ্যাঁ বা না বলুন।',
    mr: 'कृपया हो किंवा नाही सांगा.',
  },
  correction: {
    hi: 'क्या गलत है, बताइए।',
    en: 'Please tell me what is wrong.',
    ta: 'எது தவறு என்று சொல்லுங்கள்.',
    bn: 'কোনটা ভুল, বলুন।',
    mr: 'काय चुकीचे आहे ते सांगा.',
  },
  summary: {
    hi: 'मैंने समझा: {complaint}, {duration} से।{also}{age} क्या यह सही है?',
    en: 'Here is what I understood: {complaint} for {duration}.{also}{age} Is this correct?',
    ta: 'நான் புரிந்துகொண்டது: {complaint}, {duration}.{also}{age} இது சரியா?',
    bn: 'আমি যা বুঝেছি: {complaint}, {duration} ধরে।{also}{age} এটা কি ঠিক?',
    mr: 'मला समजले: {complaint}, {duration} पासून.{also}{age} हे बरोबर आहे का?',
  },
  summary_also: { hi: ' साथ में: {x}।', en: ' Also: {x}.', ta: ' கூடவே: {x}.', bn: ' সঙ্গে: {x}।', mr: ' सोबत: {x}.' },
  summary_age: { hi: ' उम्र {x} साल।', en: ' Age {x}.', ta: ' வயது {x}.', bn: ' বয়স {x}।', mr: ' वय {x}.' },
  done: {
    hi: 'धन्यवाद। यह कोड डॉक्टर को दिखाइए।',
    en: 'Thank you. Show this code to the doctor.',
    ta: 'நன்றி. இந்த குறியீட்டை மருத்துவரிடம் காட்டுங்கள்.',
    bn: 'ধন্যবাদ। এই কোডটি ডাক্তারকে দেখান।',
    mr: 'धन्यवाद. हा कोड डॉक्टरांना दाखवा.',
  },
  urgent: {
    hi: 'यह गंभीर हो सकता है। तुरंत इमरजेंसी काउंटर पर जाइए।',
    en: 'This may be serious. Please go to the emergency counter right now.',
    ta: 'இது தீவிரமாக இருக்கலாம். உடனே அவசர சிகிச்சை பிரிவுக்கு செல்லுங்கள்.',
    bn: 'এটা গুরুতর হতে পারে। এখনই জরুরি বিভাগে যান।',
    mr: 'हे गंभीर असू शकते. लगेच इमर्जन्सी काउंटरवर जा.',
  },
  rx_ready: {
    hi: 'आपकी दवा की पर्ची आ गई है।',
    en: 'Your prescription is ready.',
    ta: 'உங்கள் மருந்துச் சீட்டு வந்துவிட்டது.',
    bn: 'আপনার প্রেসক্রিপশন এসে গেছে।',
    mr: 'तुमची औषधाची चिठ्ठी आली आहे.',
  },
};

export const OPTIONS = {
  yes: { hi: 'हाँ', en: 'Yes', ta: 'ஆம்', bn: 'হ্যাঁ', mr: 'हो' },
  no: { hi: 'नहीं', en: 'No', ta: 'இல்லை', bn: 'না', mr: 'नाही' },
  dontknow: { hi: 'पता नहीं', en: "Don't know", ta: 'தெரியாது', bn: 'জানি না', mr: 'माहीत नाही' },
  mild: { hi: 'हल्का', en: 'Mild', ta: 'லேசாக', bn: 'অল্প', mr: 'थोडा' },
  moderate: { hi: 'बीच का', en: 'Medium', ta: 'நடுத்தரம்', bn: 'মাঝারি', mr: 'मध्यम' },
  severe: { hi: 'बहुत ज़्यादा', en: 'Severe', ta: 'மிக அதிகம்', bn: 'খুব বেশি', mr: 'खूप जास्त' },
};

export const COMPLAINT_LABELS = {
  cough: { hi: 'खांसी', en: 'cough', ta: 'இருமல்', bn: 'কাশি', mr: 'खोकला' },
  fever: { hi: 'बुखार', en: 'fever', ta: 'காய்ச்சல்', bn: 'জ্বর', mr: 'ताप' },
  tooth: { hi: 'दांत में दर्द', en: 'toothache', ta: 'பல் வலி', bn: 'দাঁতে ব্যথা', mr: 'दातदुखी' },
  stomach: { hi: 'पेट की तकलीफ़', en: 'stomach problem', ta: 'வயிற்று பிரச்சனை', bn: 'পেটের সমস্যা', mr: 'पोटाचा त्रास' },
  head: { hi: 'सिरदर्द', en: 'headache', ta: 'தலைவலி', bn: 'মাথাব্যথা', mr: 'डोकेदुखी' },
  cold: { hi: 'सर्दी-जुकाम', en: 'cold', ta: 'சளி', bn: 'সর্দি', mr: 'सर्दी' },
  body: { hi: 'बदन या जोड़ों में दर्द', en: 'body or joint pain', ta: 'உடல் வலி', bn: 'গায়ে বা গাঁটে ব্যথা', mr: 'अंगदुखी' },
  skin: { hi: 'त्वचा की तकलीफ़', en: 'skin problem', ta: 'தோல் பிரச்சனை', bn: 'চামড়ার সমস্যা', mr: 'त्वचेचा त्रास' },
  other: { hi: 'तकलीफ़', en: 'health problem', ta: 'உடல்நலப் பிரச்சனை', bn: 'সমস্যা', mr: 'त्रास' },
};

export const UNIT_LABELS = {
  day: { hi: 'दिन', en: ['day', 'days'], ta: 'நாள்', bn: 'দিন', mr: 'दिवस' },
  week: { hi: 'हफ्ते', en: ['week', 'weeks'], ta: 'வாரம்', bn: 'সপ্তাহ', mr: 'आठवडे' },
  month: { hi: 'महीने', en: ['month', 'months'], ta: 'மாதம்', bn: 'মাস', mr: 'महिने' },
  year: { hi: 'साल', en: ['year', 'years'], ta: 'வருடம்', bn: 'বছর', mr: 'वर्षे' },
};

export const AGE_UNIT = { hi: 'साल', en: 'years', ta: 'வயது', bn: 'বছর', mr: 'वर्षे' };

/** Follow-up symptom questions. `redFlagYes` marks questions where "yes" is an emergency. */
export const RELATED = {
  fever_night: {
    q: { hi: 'क्या शाम या रात को बुखार आता है?', en: 'Do you get fever in the evening or at night?', ta: 'மாலை அல்லது இரவில் காய்ச்சல் வருகிறதா?', bn: 'সন্ধ্যা বা রাতে কি জ্বর আসে?', mr: 'संध्याकाळी किंवा रात्री ताप येतो का?' },
    label: { hi: 'शाम को बुखार', en: 'evening fever', ta: 'மாலை காய்ச்சல்', bn: 'সন্ধ্যায় জ্বর', mr: 'संध्याकाळी ताप' },
  },
  weight_loss: {
    q: { hi: 'क्या हाल में वज़न कम हुआ है?', en: 'Have you lost weight recently?', ta: 'சமீபத்தில் எடை குறைந்ததா?', bn: 'সম্প্রতি কি ওজন কমেছে?', mr: 'अलीकडे वजन कमी झाले आहे का?' },
    label: { hi: 'वज़न कम होना', en: 'weight loss', ta: 'எடை குறைவு', bn: 'ওজন কমা', mr: 'वजन कमी' },
  },
  blood_cough: {
    redFlagYes: 'blood',
    q: { hi: 'क्या खांसी में खून आता है?', en: 'Is there blood when you cough?', ta: 'இருமும்போது ரத்தம் வருகிறதா?', bn: 'কাশির সঙ্গে কি রক্ত আসে?', mr: 'खोकल्यात रक्त येते का?' },
    label: { hi: 'खांसी में खून', en: 'blood in cough', ta: 'இருமலில் ரத்தம்', bn: 'কাশিতে রক্ত', mr: 'खोकल्यात रक्त' },
  },
  chills: {
    q: { hi: 'क्या ठंड लगकर कंपकंपी के साथ बुखार आता है?', en: 'Does the fever come with chills and shivering?', ta: 'குளிர் நடுக்கத்துடன் காய்ச்சல் வருகிறதா?', bn: 'কাঁপুনি দিয়ে কি জ্বর আসে?', mr: 'थंडी वाजून ताप येतो का?' },
    label: { hi: 'कंपकंपी', en: 'chills', ta: 'குளிர் நடுக்கம்', bn: 'কাঁপুনি', mr: 'थंडी वाजणे' },
  },
  body_ache: {
    q: { hi: 'क्या बदन में दर्द या सिरदर्द है?', en: 'Do you have body ache or headache?', ta: 'உடல் வலி அல்லது தலைவலி இருக்கிறதா?', bn: 'গায়ে ব্যথা বা মাথাব্যথা আছে?', mr: 'अंगदुखी किंवा डोकेदुखी आहे का?' },
    label: { hi: 'बदन दर्द', en: 'body ache', ta: 'உடல் வலி', bn: 'গায়ে ব্যথা', mr: 'अंगदुखी' },
  },
  rash: {
    q: { hi: 'क्या शरीर पर दाने निकले हैं?', en: 'Is there any rash on the body?', ta: 'உடலில் தடிப்பு ஏதாவது இருக்கிறதா?', bn: 'শরীরে কি ফুসকুড়ি হয়েছে?', mr: 'अंगावर पुरळ आले आहे का?' },
    label: { hi: 'दाने', en: 'rash', ta: 'தடிப்பு', bn: 'ফুসকুড়ি', mr: 'पुरळ' },
  },
  fever: {
    q: { hi: 'क्या बुखार भी है?', en: 'Do you also have fever?', ta: 'காய்ச்சலும் இருக்கிறதா?', bn: 'জ্বরও আছে কি?', mr: 'तापही आहे का?' },
    label: { hi: 'बुखार', en: 'fever', ta: 'காய்ச்சல்', bn: 'জ্বর', mr: 'ताप' },
  },
  throat: {
    q: { hi: 'क्या गले में दर्द है?', en: 'Do you have a sore throat?', ta: 'தொண்டை வலி இருக்கிறதா?', bn: 'গলায় ব্যথা আছে?', mr: 'घसा दुखतो का?' },
    label: { hi: 'गले में दर्द', en: 'sore throat', ta: 'தொண்டை வலி', bn: 'গলা ব্যথা', mr: 'घसा दुखणे' },
  },
  breath: {
    redFlagYes: 'breathless',
    q: { hi: 'क्या सांस लेने में तकलीफ़ है?', en: 'Is it hard to breathe?', ta: 'மூச்சு விடுவதில் சிரமம் இருக்கிறதா?', bn: 'শ্বাস নিতে কি কষ্ট হচ্ছে?', mr: 'श्वास घ्यायला त्रास होतो का?' },
    label: { hi: 'सांस में तकलीफ़', en: 'difficulty breathing', ta: 'மூச்சுத் திணறல்', bn: 'শ্বাসকষ্ট', mr: 'श्वास घेण्यास त्रास' },
  },
  cold_hot: {
    q: { hi: 'क्या ठंडा या गरम खाने-पीने से दर्द बढ़ता है?', en: 'Does the pain get worse with cold or hot food?', ta: 'குளிர்ந்த அல்லது சூடான உணவால் வலி அதிகமாகிறதா?', bn: 'ঠান্ডা বা গরম খেলে কি ব্যথা বাড়ে?', mr: 'थंड किंवा गरम खाल्ल्याने दुखणे वाढते का?' },
    label: { hi: 'ठंडा-गरम लगना', en: 'worse with cold or hot food', ta: 'குளிர்-சூடு கூச்சம்', bn: 'ঠান্ডা-গরমে ব্যথা', mr: 'थंड-गरम लागणे' },
  },
  swelling: {
    q: { hi: 'क्या चेहरे या मसूड़ों में सूजन है?', en: 'Is there swelling on the face or gums?', ta: 'முகத்தில் அல்லது ஈறுகளில் வீக்கம் இருக்கிறதா?', bn: 'মুখে বা মাড়িতে কি ফোলা আছে?', mr: 'चेहऱ्यावर किंवा हिरड्यांवर सूज आहे का?' },
    label: { hi: 'सूजन', en: 'facial or gum swelling', ta: 'வீக்கம்', bn: 'ফোলা', mr: 'सूज' },
  },
  vomiting: {
    q: { hi: 'क्या उल्टी हो रही है?', en: 'Are you vomiting?', ta: 'வாந்தி வருகிறதா?', bn: 'বমি হচ্ছে কি?', mr: 'उलट्या होत आहेत का?' },
    label: { hi: 'उल्टी', en: 'vomiting', ta: 'வாந்தி', bn: 'বমি', mr: 'उलट्या' },
  },
  loose: {
    q: { hi: 'क्या दस्त हो रहे हैं?', en: 'Do you have loose motions?', ta: 'வயிற்றுப்போக்கு இருக்கிறதா?', bn: 'পাতলা পায়খানা হচ্ছে কি?', mr: 'जुलाब होत आहेत का?' },
    label: { hi: 'दस्त', en: 'loose motions', ta: 'வயிற்றுப்போக்கு', bn: 'পাতলা পায়খানা', mr: 'जुलाब' },
  },
  vision: {
    q: { hi: 'क्या धुंधला दिखता है?', en: 'Is your vision blurred?', ta: 'பார்வை மங்கலாக இருக்கிறதா?', bn: 'চোখে কি ঝাপসা দেখছেন?', mr: 'धूसर दिसते का?' },
    label: { hi: 'धुंधला दिखना', en: 'blurred vision', ta: 'மங்கலான பார்வை', bn: 'ঝাপসা দেখা', mr: 'धूसर दिसणे' },
  },
  joint_swelling: {
    q: { hi: 'क्या जोड़ों में सूजन है?', en: 'Is there swelling in the joints?', ta: 'மூட்டுகளில் வீக்கம் இருக்கிறதா?', bn: 'গাঁটে কি ফোলা আছে?', mr: 'सांध्यांना सूज आहे का?' },
    label: { hi: 'जोड़ों में सूजन', en: 'joint swelling', ta: 'மூட்டு வீக்கம்', bn: 'গাঁট ফোলা', mr: 'सांधे सुजणे' },
  },
  injury: {
    q: { hi: 'क्या कोई चोट लगी थी या गिरे थे?', en: 'Did you have an injury or a fall?', ta: 'ஏதாவது அடிபட்டதா அல்லது விழுந்தீர்களா?', bn: 'কোনো চোট লেগেছিল বা পড়ে গিয়েছিলেন?', mr: 'काही लागले होते का किंवा पडलात का?' },
    label: { hi: 'चोट', en: 'injury or fall', ta: 'அடி', bn: 'চোট', mr: 'दुखापत' },
  },
  spreading: {
    q: { hi: 'क्या यह फैल रहा है?', en: 'Is it spreading?', ta: 'இது பரவுகிறதா?', bn: 'এটা কি ছড়াচ্ছে?', mr: 'हे पसरत आहे का?' },
    label: { hi: 'फैलना', en: 'spreading', ta: 'பரவுதல்', bn: 'ছড়ানো', mr: 'पसरणे' },
  },
  sudden: {
    q: { hi: 'क्या यह अचानक शुरू हुआ?', en: 'Did it start suddenly?', ta: 'இது திடீரென்று தொடங்கியதா?', bn: 'এটা কি হঠাৎ শুরু হয়েছে?', mr: 'हे अचानक सुरू झाले का?' },
    label: { hi: 'अचानक शुरू', en: 'sudden onset', ta: 'திடீர் தொடக்கம்', bn: 'হঠাৎ শুরু', mr: 'अचानक सुरू' },
  },
};

/** Which follow-ups each complaint gets. Pain-type complaints also get a severity question. */
export const PLANS = {
  cough: { severity: false, related: ['fever_night', 'weight_loss', 'blood_cough'] },
  fever: { severity: false, related: ['chills', 'body_ache', 'rash'] },
  cold: { severity: false, related: ['fever', 'throat', 'breath'] },
  tooth: { severity: true, related: ['cold_hot', 'swelling'] },
  stomach: { severity: true, related: ['vomiting', 'loose'] },
  head: { severity: true, related: ['vision', 'vomiting'] },
  body: { severity: true, related: ['joint_swelling', 'injury'] },
  skin: { severity: true, related: ['spreading', 'fever'] },
  other: { severity: true, related: ['fever', 'sudden'] },
};

/** Look up a phrase in `lang`, falling back to English, and fill {placeholders}. */
export function t(key, lang, vars = {}) {
  const entry = P[key];
  if (!entry) throw new Error(`Unknown phrase: ${key}`);
  let s = entry[lang] ?? entry.en;
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
  return s;
}

export const pick = (map, lang) => map[lang] ?? map.en;

export function formatDuration(d, lang) {
  if (!d) return '';
  const unit = UNIT_LABELS[d.unit];
  if (lang === 'en') return `${d.value} ${d.value === 1 ? unit.en[0] : unit.en[1]}`;
  return `${d.value} ${pick(unit, lang)}`;
}

export function options(keys, lang) {
  return keys.map((k) => pick(OPTIONS[k], lang));
}
