const emergencyTopics = [
  { pattern: /\bambulance|transport|paramedic\b/i, label: 'ambulance' },
  { pattern: /\bblood|donor|blood bank\b/i, label: 'blood-bank' },
  { pattern: /\bhospital|clinic|doctor|medical|injur|patient\b/i, label: 'medical care' },
  { pattern: /\bfire|smoke|rescue\b/i, label: 'fire or rescue' },
  { pattern: /\bshelter|food|water|relief|volunteer\b/i, label: 'relief support' },
];

function extractDetails(input) {
  const topic = emergencyTopics.find(item => item.pattern.test(input))?.label;
  const people = input.match(/\b(\d+)\s+(?:people|persons|patients|casualties)\b/i)?.[1];
  const location = input.match(/\b(?:in|near|at|around)\s+([a-z][a-z-]*(?:\s+[a-z][a-z-]*){0,2})/i)?.[1]
    ?.replace(/\s+(?:for|with|and|to|on|by)\b.*$/i, '');
  return { topic, people, location };
}

export function buildAssistantReply(input, language = 'English') {
  const query = input.trim();
  const lower = query.toLowerCase();
  const details = extractDetails(query);
  let answer;
  let intent = 'general';

  if (/\b(hello|hi|hey|help)\b/i.test(lower)) {
    intent = 'greeting';
    answer = 'I can help prepare an emergency report, find resource categories, or explain request status. What is happening, and where?';
  } else if (/\b(track|status|progress|request id|request #)\b/i.test(lower)) {
    intent = 'tracking';
    answer = 'To check progress, open Emergency requests and select your request. Its current status and coordination history are shown there. Share the request number if you want help locating the right screen.';
  } else if (/\b(demand|analytics|analysis|trend|forecast|hotspot)\b/i.test(lower)) {
    intent = 'demand-analysis';
    answer = 'Open Demand analysis to compare recorded requests by category, date, location and requested resource type. Choose a 7-, 30-, or 90-day range. Demonstration requests are labelled, and the charts are not live forecasts.';
  } else if (/\b(blood|stock|units|inventory)\b/i.test(lower) && /\b(available|availability|stock|units|how many|inventory)\b/i.test(lower)) {
    intent = 'blood-stock';
    answer = 'Open Blood coordination to see the current units and last-updated time for each blood group. Inventory here is demonstration data; qualified blood-bank staff make all clinical compatibility and release decisions.';
  } else if (/\b(available|availability|verified|resource|resources|nearby|find|search)\b/i.test(lower) && !details.topic) {
    intent = 'resource-search';
    answer = 'Open Resource discovery to search by category or area. Check each item’s confirmation status and last verification time; demonstration entries are not live provider availability. Which resource and area should you look for?';
  } else if (/\b(diagnos|medicine|medication|treatment|what should i do|first aid)\b/i.test(lower)) {
    intent = 'medical-safety';
    answer = 'I cannot diagnose or recommend treatment. If someone may be in immediate danger, contact local emergency services or a qualified clinician. I can help organize the location, number of people affected, and resource needed for a report.';
  } else if (details.topic) {
    intent = 'report-preparation';
    const extracted = [
      `resource category: ${details.topic}`,
      details.location ? `possible location: ${details.location}` : null,
      details.people ? `people affected: ${details.people}` : null,
    ].filter(Boolean).join('; ');
    answer = `I understood your message as ${extracted}. Please confirm or correct those details, then include a safe contact number. I have not submitted a request.`;
  } else {
    answer = `You asked: “${query.slice(0, 180)}${query.length > 180 ? '…' : ''}”. I can help prepare an emergency report or explain how to use the resource, request, and verification screens. What location and resource should I include?`;
  }

  if (language === 'Hindi') {
    const translated = {
      greeting: 'मैं आपातकालीन रिपोर्ट तैयार करने, संसाधन खोजने या अनुरोध की स्थिति समझाने में मदद कर सकता हूँ। क्या हुआ है और स्थान कहाँ है?',
      tracking: 'प्रगति देखने के लिए Emergency requests खोलें और अपना अनुरोध चुनें। वहाँ वर्तमान स्थिति और समन्वय इतिहास दिखेगा।',
      'demand-analysis': 'रिकॉर्ड किए गए अनुरोधों को श्रेणी, तारीख, क्षेत्र और आवश्यक संसाधन के आधार पर देखने के लिए Demand analysis खोलें। 7, 30 या 90 दिन चुनें। डेमो डेटा चिह्नित है; यह लाइव पूर्वानुमान नहीं है।',
      'blood-stock': 'हर रक्त समूह की उपलब्ध इकाइयाँ और अंतिम अपडेट देखने के लिए Blood coordination खोलें। यह प्रदर्शन डेटा है; चिकित्सा अनुकूलता और रक्त जारी करने का निर्णय योग्य रक्त-बैंक कर्मचारी ही करें।',
      'resource-search': 'Resource discovery में श्रेणी या क्षेत्र से खोजें। उपलब्धता की पुष्टि और अंतिम सत्यापन समय देखें; प्रदर्शन संसाधन लाइव उपलब्धता नहीं हैं।',
      'medical-safety': 'मैं रोग-निदान या उपचार की सलाह नहीं दे सकता। तत्काल खतरे में स्थानीय आपातकालीन सेवाओं या योग्य चिकित्सक से संपर्क करें। मैं रिपोर्ट के लिए स्थान और आवश्यक संसाधन व्यवस्थित करने में मदद कर सकता हूँ।',
      'report-preparation': `मैंने ${details.topic || 'संसाधन'} की आवश्यकता पहचानी${details.location ? `, संभावित स्थान ${details.location}` : ''}${details.people ? `, प्रभावित लोगों की संख्या ${details.people}` : ''}। कृपया पुष्टि करें या सुधारें। मैंने कोई अनुरोध जमा नहीं किया है।`,
      general: `आपने पूछा: “${query.slice(0, 120)}”。 मैं आपातकालीन रिपोर्ट तैयार करने या अनुरोध, संसाधन और सत्यापन स्क्रीन समझाने में मदद कर सकता हूँ।`,
    };
    return translated[intent] || answer;
  }
  if (language === 'Telugu') {
    const translated = {
      greeting: 'అత్యవసర నివేదిక సిద్ధం చేయడం, వనరులను కనుగొనడం లేదా అభ్యర్థన స్థితిని వివరించడంలో నేను సహాయపడగలను. ఏమి జరిగింది, స్థలం ఎక్కడ?',
      tracking: 'స్థితి కోసం Emergency requests తెరిచి మీ అభ్యర్థనను ఎంచుకోండి. అక్కడ ప్రస్తుత స్థితి మరియు సమన్వయ చరిత్ర కనిపిస్తాయి.',
      'demand-analysis': 'నమోదైన అభ్యర్థనలను వర్గం, తేదీ, ప్రాంతం, అవసరమైన వనరుల వారీగా చూడటానికి Demand analysis తెరవండి. 7, 30 లేదా 90 రోజులు ఎంచుకోండి. డెమో డేటా గుర్తించబడుతుంది; ఇది ప్రత్యక్ష అంచనా కాదు.',
      'blood-stock': 'ప్రతి రక్త వర్గం యూనిట్లు మరియు చివరి నవీకరణ సమయం కోసం Blood coordination తెరవండి. ఇది డెమో డేటా మాత్రమే; వైద్య అనుకూలత, విడుదల నిర్ణయాలు అర్హత కలిగిన సిబ్బందివే.',
      'resource-search': 'Resource discoveryలో వర్గం లేదా ప్రాంతం ఆధారంగా వెతకండి. నిర్ధారణ స్థితి, చివరి ధృవీకరణ సమయాన్ని పరిశీలించండి; డెమో వనరులు ప్రత్యక్ష లభ్యత కావు.',
      'medical-safety': 'నేను వ్యాధి నిర్ధారణ లేదా చికిత్స సూచనలు ఇవ్వలేను. తక్షణ ప్రమాదం ఉంటే స్థానిక అత్యవసర సేవలు లేదా అర్హత కలిగిన వైద్యుడిని సంప్రదించండి. నివేదిక వివరాలను సిద్ధం చేయడంలో సహాయం చేస్తాను.',
      'report-preparation': `మీ సందేశంలో ${details.topic || 'వనరు'} అవసరం గుర్తించాను${details.location ? `; సాధ్యమైన స్థలం ${details.location}` : ''}${details.people ? `; ప్రభావితుల సంఖ్య ${details.people}` : ''}. దయచేసి నిర్ధారించండి లేదా సరిచేయండి. నేను అభ్యర్థనను సమర్పించలేదు.`,
      general: `మీరు అడిగింది: “${query.slice(0, 120)}”。 అత్యవసర నివేదిక సిద్ధం చేయడంలో లేదా అభ్యర్థన, వనరులు, ధృవీకరణ పేజీలను వివరించడంలో సహాయపడగలను.`,
    };
    return translated[intent] || answer;
  }
  return answer;
}
