export interface CaseSection {
  key: string;
  label: string;
  prompt: string;
  helperTip: string;
}

type LangKey = 'English' | 'Hindi' | 'Telugu' | 'Tamil' | 'Kannada';

const SECTION_TRANSLATIONS: Record<
  LangKey,
  Array<{ key: string; label: string; prompt: string; helperTip: string }>
> = {
  English: [
    { key: 'chief_complaint', label: 'Chief Complaint', prompt: 'What is the main health concern or symptom bringing you in today?', helperTip: 'Describe your primary symptom in your own words.' },
    { key: 'present_illness', label: 'Present Illness', prompt: 'Could you describe how this symptom started and how it has progressed?', helperTip: 'Mention what makes it better or worse, and any accompanying symptoms.' },
    { key: 'duration', label: 'Duration of Symptoms', prompt: 'When did these symptoms first begin, and are they constant or intermittent?', helperTip: 'e.g., 3 days ago, 2 weeks, comes and goes.' },
    { key: 'severity', label: 'Severity', prompt: 'On a scale of 1 to 10 (where 10 is the most severe), how intense are your symptoms right now?', helperTip: 'Include whether it affects your daily activities or sleep.' },
    { key: 'previous_illnesses', label: 'Previous Illnesses', prompt: 'Do you have any past medical conditions such as diabetes, hypertension, asthma, or thyroid issues?', helperTip: 'Type "None" if you have no prior chronic illnesses.' },
    { key: 'surgical_history', label: 'Surgical History', prompt: 'Have you ever had any surgeries, hospitalizations, or major procedures in the past?', helperTip: 'Include approximate year if applicable, or "None".' },
    { key: 'current_medications', label: 'Current Medications', prompt: 'What prescription medicines, over-the-counter drugs, or herbal/AYUSH supplements are you currently taking?', helperTip: 'Include dosages if you know them, or "None".' },
    { key: 'drug_allergies', label: 'Drug & Allergy History', prompt: 'Do you have any known allergies to medications, foods, or environmental triggers?', helperTip: 'Mention the reaction (e.g., rash, swelling) if any.' },
    { key: 'family_history', label: 'Family History', prompt: 'Are there any medical conditions that run in your immediate family (parents, siblings)?', helperTip: 'e.g., heart disease, diabetes, migraine, cancer.' },
    { key: 'personal_history', label: 'Personal History', prompt: 'Could you share brief details about your lifestyle — diet, sleep, occupation, and tobacco/alcohol use?', helperTip: 'Helps the doctor understand daily triggers and habits.' },
    { key: 'review_of_systems', label: 'Review of Systems', prompt: 'Finally, are you experiencing any other symptoms such as fever, fatigue, appetite changes, dizziness, or breathing difficulty?', helperTip: 'Mention anything else you noticed recently.' },
  ],
  Hindi: [
    { key: 'chief_complaint', label: 'मुख्य शिकायत', prompt: 'आज आपको मुख्य रूप से क्या स्वास्थ्य समस्या या लक्षण महसूस हो रहे हैं?', helperTip: 'अपने मुख्य लक्षण को सरल शब्दों में बताएं।' },
    { key: 'present_illness', label: 'वर्तमान बीमारी का विवरण', prompt: 'कृपया बताएं कि यह लक्षण कैसे शुरू हुआ और समय के साथ कैसे बढ़ा है?', helperTip: 'बताएं कि किस चीज़ से आराम मिलता है या तकलीफ बढ़ती है।' },
    { key: 'duration', label: 'लक्षणों की अवधि', prompt: 'ये लक्षण सबसे पहले कब शुरू हुए थे, और क्या ये लगातार हैं या रुक-रुक कर आते हैं?', helperTip: 'जैसे: 3 दिन से, 2 सप्ताह से।' },
    { key: 'severity', label: 'गंभीरता', prompt: '1 से 10 के पैमाने पर (10 सबसे गंभीर), अभी आपके लक्षण कितने तीव्र हैं?', helperTip: 'बताएं कि क्या इससे आपकी नींद या दैनिक काम प्रभावित होते हैं।' },
    { key: 'previous_illnesses', label: 'पिछली बीमारियाँ', prompt: 'क्या आपको पहले से मधुमेह, उच्च रक्तचाप, अस्थमा या थायरॉइड जैसी कोई बीमारी रही है?', helperTip: 'यदि कोई नहीं है तो "नहीं" लिखें।' },
    { key: 'surgical_history', label: 'शल्य चिकित्सा इतिहास', prompt: 'क्या आपका पहले कभी कोई ऑपरेशन हुआ है या आप अस्पताल में भर्ती हुए हैं?', helperTip: 'यदि हाँ तो वर्ष बताएं, अन्यथा "नहीं" लिखें।' },
    { key: 'current_medications', label: 'वर्तमान दवाइयाँ', prompt: 'आप अभी कौन-सी दवाइयाँ या आयुष/हर्बल सप्लीमेंट ले रहे हैं?', helperTip: 'दवा का नाम और खुराक बताएं, या "कोई नहीं" लिखें।' },
    { key: 'drug_allergies', label: 'दवा और एलर्जी इतिहास', prompt: 'क्या आपको किसी दवा, भोजन या अन्य चीज़ से एलर्जी है?', helperTip: 'यदि हो तो प्रतिक्रिया (जैसे चकत्ते, सूजन) बताएं।' },
    { key: 'family_history', label: 'पारिवारिक इतिहास', prompt: 'क्या आपके माता-पिता या भाई-बहनों को कोई आनुवंशिक या पुरानी बीमारी है?', helperTip: 'जैसे हृदय रोग, मधुमेह, माइग्रेन।' },
    { key: 'personal_history', label: 'व्यक्तिगत और जीवनशैली', prompt: 'कृपया अपने आहार, नींद, व्यवसाय और तंबाकू/शराब की आदतों के बारे में संक्षेप में बताएं।', helperTip: 'इससे डॉक्टर को दैनिक कारण समझने में मदद मिलती है।' },
    { key: 'review_of_systems', label: 'अन्य शारीरिक लक्षण', prompt: 'अंत में, क्या आपको बुखार, थकान, भूख में बदलाव, चक्कर या सांस लेने में कठिनाई जैसे अन्य लक्षण हैं?', helperTip: 'हाल ही में महसूस हुए किसी भी अन्य लक्षण का उल्लेख करें।' },
  ],
  Telugu: [
    { key: 'chief_complaint', label: 'ప్రధాన సమస్య', prompt: 'ఈరోజు మిమ్మల్ని ఇబ్బంది పెడుతున్న ప్రధాన ఆరోగ్య సమస్య లేదా లక్షణం ఏమిటి?', helperTip: 'మీ ప్రధాన లక్షణాన్ని మీ స్వంత మాటల్లో వివరించండి.' },
    { key: 'present_illness', label: 'ప్రస్తుత అనారోగ్యం', prompt: 'ఈ లక్షణం ఎలా మొదలైంది మరియు ఇప్పటివరకు ఎలా మారిందో వివరించగలరా?', helperTip: 'లక్షణం దేనివల్ల తగ్గుతుందో లేదా పెరుగుతుందో తెలపండి.' },
    { key: 'duration', label: 'లక్షణాల వ్యవధి', prompt: 'ఈ లక్షణాలు ఎప్పుడు ప్రారంభమయ్యాయి? ఇవి నిరంతరంగా ఉన్నాయా లేదా మధ్యమధ్యలో వస్తున్నాయా?', helperTip: 'ఉదా: 3 రోజుల నుండి, 2 వారాల నుండి.' },
    { key: 'severity', label: 'తీవ్రత', prompt: '1 నుండి 10 స్కేల్‌లో (10 అత్యధికం), ప్రస్తుతం మీ లక్షణాల తీవ్రత ఎంత ఉంది?', helperTip: 'మీ రోజువారీ పనులు లేదా నిద్రపై ప్రభావం ఉందో తెలపండి.' },
    { key: 'previous_illnesses', label: 'గత అనారోగ్యాలు', prompt: 'మీకు గతంలో మధుమేహం, రక్తపోటు, ఆస్తమా లేదా థైరాయిడ్ వంటి సమస్యలు ఉన్నాయా?', helperTip: 'లేకపోతే "లేవు" అని టైప్ చేయండి.' },
    { key: 'surgical_history', label: 'శస్త్రచికిత్స చరిత్ర', prompt: 'మీకు గతంలో ఏవైనా ఆపరేషన్లు లేదా ఆసుపత్రిలో చేరిన సందర్భాలు ఉన్నాయా?', helperTip: 'సంవత్సరం తెలపండి లేదా "లేవు" అని రాయండి.' },
    { key: 'current_medications', label: 'ప్రస్తుత మందులు', prompt: 'మీరు ప్రస్తుతం ఏవైనా మందులు లేదా ఆయుష్ సప్లిమెంట్లు వాడుతున్నారా?', helperTip: 'మందుల పేర్లు తెలపండి లేదా "లేవు" అని రాయండి.' },
    { key: 'drug_allergies', label: 'మందులు & అలర్జీ చరిత్ర', prompt: 'మీకు ఏవైనా మందులు, ఆహారం లేదా ఇతర వాటి వల్ల అలర్జీలు ఉన్నాయా?', helperTip: 'దద్దుర్లు లేదా వాపు వంటివి ఉంటే తెలపండి.' },
    { key: 'family_history', label: 'కుటుంబ చరిత్ర', prompt: 'మీ తల్లిదండ్రులు లేదా తోబుట్టువులకు ఏవైనా దీర్ఘకాలిక వ్యాధులు ఉన్నాయా?', helperTip: 'ఉదా: గుండె జబ్బులు, మధుమేహం, మైగ్రేన్.' },
    { key: 'personal_history', label: 'వ్యక్తిగత అలవాట్లు', prompt: 'మీ ఆహారం, నిద్ర, వృత్తి మరియు పొగాకు/మద్యం అలవాట్ల గురించి క్లుప్తంగా చెప్పగలరా?', helperTip: 'రోజువారీ అలవాట్లను డాక్టర్ అర్థం చేసుకోవడానికి సహాయపడుతుంది.' },
    { key: 'review_of_systems', label: 'ఇతర శారీరక లక్షణాలు', prompt: 'చివరగా, జ్వరం, అలసట, ఆకలి మార్పులు, తలతిరగడం లేదా శ్వాస ఇబ్బంది వంటి ఇతర లక్షణాలు ఉన్నాయా?', helperTip: 'ఇటీవల గమనించిన ఇతర లక్షణాలను తెలపండి.' },
  ],
  Tamil: [
    { key: 'chief_complaint', label: 'முதன்மைப் புகார்', prompt: 'இன்று உங்களை மருத்துவமனைக்கு வரச் செய்த முக்கிய உடல்நலக் குறைவு அல்லது அறிகுறி என்ன?', helperTip: 'உங்கள் முதன்மை அறிகுறியை உங்கள் சொந்த வார்த்தைகளில் விவரிக்கவும்.' },
    { key: 'present_illness', label: 'தற்போதைய நோய் விவரம்', prompt: 'இந்த அறிகுறி எப்படித் தொடங்கியது மற்றும் எவ்வாறு வளர்ந்தது என்பதை விவரிக்க முடியுமா?', helperTip: 'எதனால் குறைகிறது அல்லது அதிகரிக்கிறது என்பதைக் குறிப்பிடவும்.' },
    { key: 'duration', label: 'அறிகுறிகளின் கால அளவு', prompt: 'இந்த அறிகுறிகள் எப்போது தொடங்கின? தொடர்ந்து உள்ளதா அல்லது விட்டுவிட்டு வருகிறதா?', helperTip: 'எ.கா: 3 நாட்களாக, 2 வாரங்களாக.' },
    { key: 'severity', label: 'தீவிரம்', prompt: '1 முதல் 10 அளவுகோலில் (10 மிகக் கடுமையானது), உங்கள் அறிகுறிகள் இப்போது எவ்வளவு தீவிரமாக உள்ளன?', helperTip: 'தினசரி வேலைகள் அல்லது தூக்கத்தைப் பாதிக்கிறதா என்பதைக் குறிப்பிடவும்.' },
    { key: 'previous_illnesses', label: 'முந்தைய நோய்கள்', prompt: 'உங்களுக்கு நீரிழிவு, உயர் இரத்த அழுத்தம், ஆஸ்துமா அல்லது தைராய்டு போன்ற பழைய நோய்கள் உள்ளதா?', helperTip: 'இல்லையெனில் "இல்லை" எனத் தட்டச்சு செய்யவும்.' },
    { key: 'surgical_history', label: 'அறுவை சிகிச்சை வரலாறு', prompt: 'கடந்த காலத்தில் உங்களுக்கு ஏதேனும் அறுவை சிகிச்சைகள் அல்லது மருத்துவமனை அனுமதி நடந்ததா?', helperTip: 'ஆண்டு தெரிந்தால் குறிப்பிடவும் அல்லது "இல்லை" என எழுதவும்.' },
    { key: 'current_medications', label: 'தற்போதைய மருந்துகள்', prompt: 'நீங்கள் தற்போது என்ன மருந்துகள் அல்லது ஆயுஷ்/மூலிகை மருந்துகள் எடுத்துக்கொள்கிறீர்கள்?', helperTip: 'மருந்துகளின் பெயரைக் குறிப்பிடவும் அல்லது "இல்லை" என எழுதவும்.' },
    { key: 'drug_allergies', label: 'மருந்து மற்றும் ஒவ்வாமை வரலாறு', prompt: 'உங்களுக்கு மருந்துகள், உணவு அல்லது வேறு எதற்கேனும் ஒவ்வாமை (அலர்ஜி) உள்ளதா?', helperTip: 'தடிப்பு அல்லது வீக்கம் போன்ற எதிர்வினை இருந்தால் குறிப்பிடவும்.' },
    { key: 'family_history', label: 'குடும்ப வரலாறு', prompt: 'உங்கள் பெற்றோர் அல்லது சகோதரர்களுக்கு ஏதேனும் மரபுவழி அல்லது நாள்பட்ட நோய்கள் உள்ளதா?', helperTip: 'எ.கா: இதய நோய், நீரிழிவு, ஒற்றைத் தலைவலி.' },
    { key: 'personal_history', label: 'தனிப்பட்ட வாழ்க்கை முறை', prompt: 'உங்கள் உணவு, தூக்கம், தொழில் மற்றும் புகை/மது பழக்கங்கள் பற்றி சுருக்கமாகக் கூற முடியுமா?', helperTip: 'மருத்துவர் உங்கள் அன்றாட பழக்கங்களைப் புரிந்துகொள்ள உதவும்.' },
    { key: 'review_of_systems', label: 'மற்ற உடல் அறிகுறிகள்', prompt: 'இறுதியாக, காய்ச்சல், சோர்வு, பசி மாற்றம், தலைசுற்றல் அல்லது மூச்சுத்திணறல் போன்ற பிற அறிகுறிகள் உள்ளனவா?', helperTip: 'சமீபத்தில் கவனித்த வேறு அறிகுறிகளைக் குறிப்பிடவும்.' },
  ],
  Kannada: [
    { key: 'chief_complaint', label: 'ಮುಖ್ಯ ದೂರು', prompt: 'ಇಂದು ನಿಮ್ಮನ್ನು ತೊಂದರೆಗೊಳಿಸುತ್ತಿರುವ ಮುಖ್ಯ ಆರೋಗ್ಯ ಸಮಸ್ಯೆ ಅಥವಾ ಲಕ್ಷಣ ಯಾವುದು?', helperTip: 'ನಿಮ್ಮ ಮುಖ್ಯ ಲಕ್ಷಣವನ್ನು ನಿಮ್ಮದೇ ಮಾತುಗಳಲ್ಲಿ ವಿವರಿಸಿ.' },
    { key: 'present_illness', label: 'ಪ್ರಸ್ತುತ ಅನಾರೋಗ್ಯ', prompt: 'ಈ ಲಕ್ಷಣ ಹೇಗೆ ಪ್ರಾರಂಭವಾಯಿತು ಮತ್ತು ಹೇಗೆ ಮುಂದುವರಿದಿದೆ ಎಂದು ವಿವರಿಸಬಹುದೇ?', helperTip: 'ಯಾವುದರಿಂದ ಕಡಿಮೆಯಾಗುತ್ತದೆ ಅಥವಾ ಹೆಚ್ಚಾಗುತ್ತದೆ ಎಂದು ತಿಳಿಸಿ.' },
    { key: 'duration', label: 'ಲಕ್ಷಣಗಳ ಅವಧಿ', prompt: 'ಈ ಲಕ್ಷಣಗಳು ಮೊದಲು ಯಾವಾಗ ಪ್ರಾರಂಭವಾದವು? ಇವು ನಿರಂತರವಾಗಿವೆಯೇ ಅಥವಾ ಬಂದು ಹೋಗುತ್ತವೆಯೇ?', helperTip: 'ಉದಾ: 3 ದಿನಗಳಿಂದ, 2 ವಾರಗಳಿಂದ.' },
    { key: 'severity', label: 'ತೀವ್ರತೆ', prompt: '1 ರಿಂದ 10 ರ ಮಾಪಕದಲ್ಲಿ (10 ಅತ್ಯಂತ ತೀವ್ರ), ಈಗ ನಿಮ್ಮ ಲಕ್ಷಣಗಳ ತೀವ್ರತೆ ಎಷ್ಟಿದೆ?', helperTip: 'ದೈನಂದಿನ ಕೆಲಸ ಅಥವಾ ನಿದ್ರೆಗೆ ತೊಂದರೆಯಾಗುತ್ತಿದೆಯೇ ಎಂದು ತಿಳಿಸಿ.' },
    { key: 'previous_illnesses', label: 'ಹಿಂದಿನ ಕಾಯಿಲೆಗಳು', prompt: 'ನಿಮಗೆ ಹಿಂದೆ ಮಧುಮೇಹ, ರಕ್ತದೊತ್ತಡ, ಅಸ್ತಮಾ ಅಥವಾ ಥೈರಾಯ್ಡ್ ನಂತಹ ಕಾಯಿಲೆಗಳಿದ್ದವೇ?', helperTip: 'ಇಲ್ಲದಿದ್ದರೆ "ಇಲ್ಲ" ಎಂದು ಟೈಪ್ ಮಾಡಿ.' },
    { key: 'surgical_history', label: 'ಶಸ್ತ್ರಚಿಕಿತ್ಸಾ ಇತಿಹಾಸ', prompt: 'ನಿಮಗೆ ಹಿಂದೆ ಯಾವುದಾದರೂ ಶಸ್ತ್ರಚಿಕಿತ್ಸೆ ಅಥವಾ ಆಸ್ಪತ್ರೆಗೆ ದಾಖಲಾದ ಇತಿಹಾಸವಿದೆಯೇ?', helperTip: 'ವರ್ಷ ತಿಳಿಸಿ ಅಥವಾ "ಇಲ್ಲ" ಎಂದು ಬರೆಯಿರಿ.' },
    { key: 'current_medications', label: 'ಪ್ರಸ್ತುತ ಔಷಧಿಗಳು', prompt: 'ನೀವು ಪ್ರಸ್ತುತ ಯಾವ ಔಷಧಿಗಳು ಅಥವಾ ಆಯುಷ್ ಪೂರಕಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದೀರಿ?', helperTip: 'ಔಷಧಿಗಳ ಹೆಸರನ್ನು ತಿಳಿಸಿ ಅಥವಾ "ಇಲ್ಲ" ಎಂದು ಬರೆಯಿರಿ.' },
    { key: 'drug_allergies', label: 'ಔಷಧ ಮತ್ತು ಅಲರ್ಜಿ ಇತಿಹಾಸ', prompt: 'ನಿಮಗೆ ಯಾವುದೇ ಔಷಧಿ, ಆಹಾರ ಅಥವಾ ಇತರ ವಸ್ತುಗಳಿಂದ ಅಲರ್ಜಿ ಇದೆಯೇ?', helperTip: 'ದದ್ದು ಅಥವಾ ಊತ ಕಂಡುಬಂದಿದ್ದರೆ ತಿಳಿಸಿ.' },
    { key: 'family_history', label: 'ಕುಟುಂಬದ ಇತಿಹಾಸ', prompt: 'ನಿಮ್ಮ ಪೋಷಕರು ಅಥವಾ ಒಡಹುಟ್ಟಿದವರಿಗೆ ಯಾವುದೇ ದೀರ್ಘಕಾಲದ ಕಾಯಿಲೆಗಳು ಇವೆಯೇ?', helperTip: 'ಉದಾ: ಹೃದ್ರೋಗ, ಮಧುಮೇಹ, ಮೈಗ್ರೇನ್.' },
    { key: 'personal_history', label: 'ವೈಯಕ್ತಿಕ ಜೀವನಶೈಲಿ', prompt: 'ನಿಮ್ಮ ಆಹಾರ, ನಿದ್ರೆ, ಉದ್ಯೋಗ ಮತ್ತು ತಂಬಾಕು/ಮದ್ಯಪಾನ ಅಭ್ಯಾಸಗಳ ಬಗ್ಗೆ ಸಂಕ್ಷಿಪ್ತವಾಗಿ ತಿಳಿಸಬಹುದೇ?', helperTip: 'ದೈನಂದಿನ ಕಾರಣಗಳನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ವೈದ್ಯರಿಗೆ ಸಹಾಯವಾಗುತ್ತದೆ.' },
    { key: 'review_of_systems', label: 'ಇತರ ದೈಹಿಕ ಲಕ್ಷಣಗಳು', prompt: 'ಕೊನೆಯದಾಗಿ, ಜ್ವರ, ಆಯಾಸ, ಹಸಿವಿನ ಬದಲಾವಣೆ, ತಲೆಸುತ್ತು ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆಯಂತಹ ಇತರ ಲಕ್ಷಣಗಳಿವೆಯೇ?', helperTip: 'ಇತ್ತೀಚೆಗೆ ಗಮನಿಸಿದ ಇತರ ಲಕ್ಷಣಗಳನ್ನು ತಿಳಿಸಿ.' },
  ],
};

export const CASE_SECTIONS: CaseSection[] = SECTION_TRANSLATIONS.English;

export function getCaseSections(language = 'English'): CaseSection[] {
  const key = (Object.keys(SECTION_TRANSLATIONS).includes(language) ? language : 'English') as LangKey;
  return SECTION_TRANSLATIONS[key];
}

export interface RedFlagDetection {
  category: string;
  severity: 'moderate' | 'high' | 'critical';
  description: string;
}

export function detectRedFlags(text: string): RedFlagDetection[] {
  const lower = text.toLowerCase();
  const flags: RedFlagDetection[] = [];

  if (/chest pain|chest tightness|crushing|radiating to arm|jaw pain|सीने में दर्द|ఛాతీ నొప్పి|நெஞ்சு வலி|ಎದೆ ನೋವು/.test(lower)) {
    flags.push({
      category: 'Cardiopulmonary Warning',
      severity: 'critical',
      description: 'Patient reported chest pain or chest tightness — requires urgent clinical triage.',
    });
  }
  if (/shortness of breath|difficulty breathing|can't breathe|dyspnea|breathless|सांस|శ్వాస|மூச்சு|ಉಸಿರಾಟ/.test(lower)) {
    flags.push({
      category: 'Respiratory Distress',
      severity: 'high',
      description: 'Patient reported shortness of breath or breathing difficulty.',
    });
  }
  if (/102|103|104|high fever|persistent fever|तेज बुखार|అధిక జ్వరం|கடும் காய்ச்சல்|ತೀವ್ರ ಜ್ವರ/.test(lower)) {
    flags.push({
      category: 'High / Persistent Fever',
      severity: 'high',
      description: 'Patient reported high-grade or persistent fever requiring physician evaluation.',
    });
  }
  if (/fainting|unconscious|seizure|sudden weakness|slurred speech|vision loss/.test(lower)) {
    flags.push({
      category: 'Neurological Red Flag',
      severity: 'critical',
      description: 'Patient reported neurological warning symptoms (syncope, weakness, or sensory deficit).',
    });
  }
  if (/severe bleeding|blood in stool|vomiting blood|hemoptysis/.test(lower)) {
    flags.push({
      category: 'Hemorrhagic Warning',
      severity: 'critical',
      description: 'Patient reported acute bleeding symptoms.',
    });
  }

  return flags;
}

export function getAiMode(): 'live_api' | 'sample_fallback' {
  if (process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY) {
    return 'live_api';
  }
  return 'sample_fallback';
}

const ACK_TEXT: Record<LangKey, string> = {
  English: 'Thank you. I have organized your response into the clinical intake record.',
  Hindi: 'धन्यवाद। मैंने आपका उत्तर क्लिनिकल रिकॉर्ड में व्यवस्थित कर दिया है।',
  Telugu: 'ధన్యవాదాలు. మీ సమాధానాన్ని క్లినికల్ రికార్డులో నమోదు చేశాను.',
  Tamil: 'நன்றி. உங்கள் பதிலை மருத்துவப் பதிவில் சேர்த்துள்ளேன்.',
  Kannada: 'ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಕ್ಲಿನಿಕಲ್ ದಾಖಲೆಯಲ್ಲಿ ಸೇರಿಸಿದ್ದೇನೆ.',
};

const FEVER_FOLLOWUP: Record<LangKey, string> = {
  English: 'Did you measure your temperature with a thermometer, and are you having chills, body ache, or sweating?',
  Hindi: 'क्या आपने थर्मामीटर से तापमान मापा है, और क्या आपको ठंड लगना, शरीर दर्द या पसीना आ रहा है?',
  Telugu: 'మీరు థర్మామీటర్‌తో జ్వరం కొలిచారా? చలి, ఒళ్ళు నొప్పులు లేదా చెమటలు ఉన్నాయా?',
  Tamil: 'தெர்மாமீட்டரில் வெப்பநிலையை அளவிட்டீர்களா? குளிர், உடல் வலி அல்லது வியர்வை உள்ளதா?',
  Kannada: 'ನೀವು ಥರ್ಮಾಮೀಟರ್‌ನಿಂದ ಜ್ವರವನ್ನು ಅಳೆದಿದ್ದೀರಾ? ಚಳಿ, ಮೈಕೈ ನೋವು ಅಥವಾ ಬೆವರು ಇದೆಯೇ?',
};

const HEADACHE_FOLLOWUP: Record<LangKey, string> = {
  English: 'Is the headache on one side or both sides, and do light, sound, or nausea accompany it?',
  Hindi: 'क्या सिरदर्द एक तरफ है या दोनों तरफ, और क्या इसके साथ रोशनी, आवाज़ से परेशानी या मतली होती है?',
  Telugu: 'తలనొప్పి ఒకవైపు ఉందా లేదా రెండు వైపులా ఉందా? వెలుతురు, శబ్దం లేదా వికారం ఉందా?',
  Tamil: 'தலைவலி ஒரு பக்கமா அல்லது இரு பக்கமா? வெளிச்சம், சத்தம் அல்லது குமட்டல் உள்ளதா?',
  Kannada: 'ತಲೆನೋವು ಒಂದು ಬದಿಯಲ್ಲಿದೆಯೇ ಅಥವಾ ಎರಡೂ ಬದಿಯಲ್ಲಿದೆಯೇ? ಬೆಳಕು, ಶಬ್ದ ಅಥವಾ ವಾಕರಿಕೆ ಇದೆಯೇ?',
};

const CHEST_FOLLOWUP: Record<LangKey, string> = {
  English: 'Does the discomfort worsen with physical exertion or deep breathing, and does it spread to your arm, neck, or back?',
  Hindi: 'क्या चलने-फिरने या गहरी सांस लेने पर यह तकलीफ बढ़ती है, और क्या दर्द हाथ, गर्दन या पीठ तक जाता है?',
  Telugu: 'శ్రమ చేసినప్పుడు లేదా లోతుగా శ్వాస తీసుకున్నప్పుడు నొప్పి పెరుగుతుందా? చేయి, మెడ లేదా వీపుకు వ్యాపిస్తుందా?',
  Tamil: 'உடல் உழைப்பு அல்லது ஆழமாக மூச்சு விடும்போது வலி அதிகரிக்கிறதா? கை, கழுத்து அல்லது முதுகுக்குப் பரவுகிறதா?',
  Kannada: 'ಶ್ರಮ ಅಥವಾ ಆಳವಾದ ಉಸಿರಾಟದ ಸಮಯದಲ್ಲಿ ಅಸ್ವಸ್ಥತೆ ಹೆಚ್ಚಾಗುತ್ತದೆಯೇ? ತೋಳು, ಕುತ್ತಿಗೆ ಅಥವಾ ಬೆನ್ನಿಗೆ ಹರಡುತ್ತದೆಯೇ?',
};

export function generateAdaptiveFollowUp(
  currentSectionKey: string,
  patientAnswer: string,
  language = 'English'
): { followUpQuestion: string | null; acknowledgement: string } {
  const lang = (Object.keys(ACK_TEXT).includes(language) ? language : 'English') as LangKey;
  const lower = patientAnswer.toLowerCase();

  if (currentSectionKey === 'chief_complaint') {
    if (/fever|temperature|chills|बुखार|జ్వరం|காய்ச்சல்|ಜ್ವರ/.test(lower)) {
      return { acknowledgement: ACK_TEXT[lang], followUpQuestion: FEVER_FOLLOWUP[lang] };
    }
    if (/headache|migraine|head pain|सिरदर्द|తలనొప్పి|தலைவலி|ತಲೆನೋವು/.test(lower)) {
      return { acknowledgement: ACK_TEXT[lang], followUpQuestion: HEADACHE_FOLLOWUP[lang] };
    }
    if (/chest|heart|palpitation|breath|सीने|ఛాతీ|நெஞ்சு|ಎದೆ/.test(lower)) {
      return { acknowledgement: ACK_TEXT[lang], followUpQuestion: CHEST_FOLLOWUP[lang] };
    }
  }

  return {
    acknowledgement: ACK_TEXT[lang],
    followUpQuestion: null,
  };
}
