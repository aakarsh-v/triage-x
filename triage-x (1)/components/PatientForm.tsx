
import React, { useState } from 'react';
import { User, Calendar, Activity, ChevronRight, Stethoscope, MapPin, Globe, CheckCircle2, Loader2, Sparkles, Building2, Heart, Baby, Bone, Droplets, Zap, ShieldAlert, X, ClipboardCheck, Video, Eye, Brain, Microchip, Headphones, FlaskConical, Accessibility, Users2, Wind } from 'lucide-react';
import VoiceInput from './VoiceInput';
import { performTriage } from '../services/geminiService';
import { Patient, UrgencyLevel, BookingType } from '../types';

interface PatientFormProps {
  onPatientAdded: (patient: Patient) => void;
  isOnlineAvailable: boolean;
  isOfflineAvailable: boolean;
  onExit?: () => void;
}

const I18N: Record<string, any> = {
  English: {
    title: "Self Registration",
    step: "Step",
    of: "of",
    greeting: "Select your language",
    nameLabel: "Full Name",
    ageLabel: "Age",
    genderLabel: "Gender",
    deptLabel: "Clinical Wing",
    modeLabel: "Consultation Mode",
    online: "Video Consultation",
    onlineDesc: "Digital session with specialist",
    offline: "In-Person Visit",
    offlineDesc: "Physical clinic check-in",
    symptomsLabel: "Describe your symptoms",
    back: "Back",
    proceed: "Continue",
    complete: "Finalize & Queue",
    analyzing: "AI Triage in Progress...",
    successTitle: "You're Checked In!",
    successSubtitle: "Your medical priority has been analyzed. Please watch the monitor.",
    exit: "Close"
  },
  Hindi: {
    title: "स्वयं पंजीकरण",
    step: "चरण",
    of: "का",
    greeting: "अपनी भाषा चुनें",
    nameLabel: "पूरा नाम",
    ageLabel: "आयु",
    genderLabel: "लिंग",
    deptLabel: "क्लिनिकल विंग",
    modeLabel: "परामर्श मोड",
    online: "वीडियो परामर्श",
    onlineDesc: "विशेषज्ञ के साथ डिजिटल सत्र",
    offline: "व्यक्तिगत मुलाकात",
    offlineDesc: "शारीरिक क्लिनिक चेक-इन",
    symptomsLabel: "अपने लक्षणों का वर्णन करें",
    back: "पीछे",
    proceed: "आगे बढ़ें",
    complete: "पूरा करें और कतार में लगें",
    analyzing: "AI ट्राइएज प्रगति पर है...",
    successTitle: "आपका चेक-इन हो गया है!",
    successSubtitle: "आपकी चिकित्सा प्राथमिकता का विश्लेषण किया गया है। कृपया मॉनिटर देखें।",
    exit: "बंद करें"
  },
  Bengali: {
    title: "স্ব-নিবন্ধন",
    step: "ধাপ",
    of: "এর",
    greeting: "আপনার ভাষা নির্বাচন করুন",
    nameLabel: "পুরো নাম",
    ageLabel: "বয়স",
    genderLabel: "লিঙ্গ",
    deptLabel: "ক্লিনিকাল উইং",
    modeLabel: "পরামর্শ মোড",
    online: "ভিডিও পরামর্শ",
    onlineDesc: "বিশেষজ্ঞের সাথে ডিজিটাল সেশন",
    offline: "ব্যক্তিগত পরিদর্শন",
    offlineDesc: "ক্লিনিক চেক-ইন",
    symptomsLabel: "আপনার লক্ষণ বর্ণনা করুন",
    back: "পিছনে",
    proceed: "এগিয়ে যান",
    complete: "চূড়ান্ত করুন",
    analyzing: "AI বিশ্লেষণ চলছে...",
    successTitle: "আপনার চেক-ইন সম্পন্ন হয়েছে!",
    successSubtitle: "আপনার চিকিৎসার অগ্রাধিকার বিশ্লেষণ করা হয়েছে। মনিটর দেখুন।",
    exit: "বন্ধ করুন"
  },
  Marathi: {
    title: "स्वयं नोंदणी",
    step: "टप्पा",
    of: "पैकी",
    greeting: "तुमची भाषा निवडा",
    nameLabel: "पूर्ण नाव",
    ageLabel: "वय",
    genderLabel: "लिंग",
    deptLabel: "क्लिनिकल विभाग",
    modeLabel: "सल्ला मोड",
    online: "व्हिडिओ सल्ला",
    onlineDesc: "तज्ज्ञांशी डिजिटल सत्र",
    offline: "प्रत्यक्ष भेट",
    offlineDesc: "क्लिनिक चेक-इन",
    symptomsLabel: "तुमच्या लक्षणांचे वर्णन करा",
    back: "मागे",
    proceed: "पुढे जा",
    complete: "पूर्ण करा",
    analyzing: "AI विश्लेषण सुरू आहे...",
    successTitle: "तुमची नोंदणी झाली आहे!",
    successSubtitle: "तुमच्या वैद्यकीय प्राधान्याचे विश्लेषण केले आहे. कृपया मॉनिटर पहा।",
    exit: "बंद करा"
  },
  Telugu: {
    title: "స్వయంగా నమోదు",
    step: "దశ",
    of: "లో",
    greeting: "మీ భాషను ఎంచుకోండి",
    nameLabel: "పూర్తి పేరు",
    ageLabel: "వయస్సు",
    genderLabel: "లింగం",
    deptLabel: "క్లినికల్ వింగ్",
    modeLabel: "సంప్రదింపు విధానం",
    online: "వీడియో సంప్రదింపు",
    onlineDesc: "నిపుణులతో డిజిటల్ సెషన్",
    offline: "ప్రత్యక్ష సందర్శన",
    offlineDesc: "క్లినిక్ చెక్-ఇన్",
    symptomsLabel: "మీ లక్షణాలను వివరించండి",
    back: "వెనుకకు",
    proceed: "కొనసాగించండి",
    complete: "పూర్తి చేయండి",
    analyzing: "AI విశ్లేషణ జరుగుతోంది...",
    successTitle: "మీరు చెక్-ఇన్ అయ్యారు!",
    successSubtitle: "మీ వైద్య ప్రాధాన్యత విశ్లేషించబడింది. దయచేసి మానిటర్ చూడండి.",
    exit: "మూసివేయి"
  },
  Tamil: {
    title: "சுய பதிவு",
    step: "படி",
    of: "இல்",
    greeting: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
    nameLabel: "முழு பெயர்",
    ageLabel: "வயது",
    genderLabel: "பாலினம்",
    deptLabel: "மருத்துவ பிரிவு",
    modeLabel: "ஆலோசனை முறை",
    online: "வீடியோ ஆலோசனை",
    onlineDesc: "நிபுணருடன் டிஜிட்டல் அமர்வு",
    offline: "நேரடி வருகை",
    offlineDesc: "நேரடி மருத்துவமனை பதிவு",
    symptomsLabel: "உங்கள் அறிகுறிகளை விவரிக்கவும்",
    back: "பின்னால்",
    proceed: "தொடரவும்",
    complete: "முடிக்கவும்",
    analyzing: "AI ஆய்வு நடக்கிறது...",
    successTitle: "நீங்கள் பதிவு செய்துள்ளீர்கள்!",
    successSubtitle: "உங்கள் மருத்துவ முன்னுரிமை ஆய்வு செய்யப்பட்டுள்ளது. திரையைப் பார்க்கவும்.",
    exit: "மூடு"
  },
  Gujarati: {
    title: "સ્વ-નોંધણી",
    step: "પગલું",
    of: "માંથી",
    greeting: "તમારી ભાષા પસંદ કરો",
    nameLabel: "પૂરું નામ",
    ageLabel: "ઉંમર",
    genderLabel: "લિંગ",
    deptLabel: "ક્લિનિકલ વિભાગ",
    modeLabel: "પરામર્શ મોડ",
    online: "વિડિયો પરામર્શ",
    onlineDesc: "નિષ્ણાત સાથે ડિજિટલ સત્ર",
    offline: "રૂબરૂ મુલાકાત",
    offlineDesc: "ક્લિનિક ચેક-ઇન",
    symptomsLabel: "તમારા લક્ષણોનું વર્ણન કરો",
    back: "પાછળ",
    proceed: "આગળ વધો",
    complete: "પૂર્ણ કરો",
    analyzing: "AI વિશ્લેષણ ચાલુ છે...",
    successTitle: "તમારી નોંધણી થઈ ગઈ છે!",
    successSubtitle: "તમારી તબીબી અગ્રતાનું વિશ્લેષણ કરવામાં આવ્યું છે. કૃપા કરીને મોનિટર જુઓ.",
    exit: "બંધ કરો"
  },
  Urdu: {
    title: "خود رجسٹریشن",
    step: "مرحلہ",
    of: "میں سے",
    greeting: "اپنی زبان منتخب کریں",
    nameLabel: "پورا نام",
    ageLabel: "عمر",
    genderLabel: "جنس",
    deptLabel: "کلینیکل ونگ",
    modeLabel: "مشورے کا طریقہ",
    online: "ویڈیو مشورہ",
    onlineDesc: "ماہر کے ساتھ ڈیجیٹل سیشن",
    offline: "بذات خود دورہ",
    offlineDesc: "کلینک میں چیک ان",
    symptomsLabel: "اپنی علامات بیان کریں",
    back: "پیچھے",
    proceed: "آگے بڑھیں",
    complete: "مکمل کریں",
    analyzing: "اے آئی تجزیہ جاری ہے...",
    successTitle: "آپ کا چیک ان ہو گیا ہے!",
    successSubtitle: "آپ کی طبی ترجیح کا تجزیہ کر لیا گیا ہے۔ براہ کرم مانیٹر دیکھیں۔",
    exit: "بند کریں"
  }
};

const LANGUAGES = [
  { id: 'English', label: 'English', sub: 'Global', flag: '🇺🇸' },
  { id: 'Hindi', label: 'हिन्दी', sub: 'India', flag: '🇮🇳' },
  { id: 'Bengali', label: 'বাংলা', sub: 'India/BD', flag: '🇮🇳' },
  { id: 'Marathi', label: 'मराठी', sub: 'India', flag: '🇮🇳' },
  { id: 'Telugu', label: 'తెలుగు', sub: 'India', flag: '🇮🇳' },
  { id: 'Tamil', label: 'தமிழ்', sub: 'India/SL', flag: '🇮🇳' },
  { id: 'Gujarati', label: 'ગુજરાતી', sub: 'India', flag: '🇮🇳' },
  { id: 'Urdu', label: 'اردو', sub: 'Pakistan/India', flag: '🇵🇰' },
  { id: 'Spanish', label: 'Español', sub: 'Spain/LATAM', flag: '🇪🇸' },
];

const DEPARTMENTS = [
  { name: 'General Medicine', icon: Stethoscope, color: 'bg-blue-500' },
  { name: 'Cardiology', icon: Heart, color: 'bg-rose-500' },
  { name: 'Pediatrics', icon: Baby, color: 'bg-pink-400' },
  { name: 'Gynecology', icon: Users2, color: 'bg-purple-500' },
  { name: 'Neurology', icon: Brain, color: 'bg-indigo-600' },
  { name: 'Emergency', icon: Zap, color: 'bg-rose-600' },
  { name: 'Orthopedics', icon: Bone, color: 'bg-orange-500' },
  { name: 'Ophthalmology', icon: Eye, color: 'bg-cyan-500' },
  { name: 'Psychiatry', icon: Brain, color: 'bg-violet-600' },
  { name: 'Dermatology', icon: Droplets, color: 'bg-emerald-500' },
  { name: 'ENT Specialist', icon: Headphones, color: 'bg-slate-600' },
  { name: 'Pulmonology', icon: Wind, color: 'bg-sky-500' },
  { name: 'Urology', icon: Droplets, color: 'bg-blue-700' },
  { name: 'Physiotherapy', icon: Accessibility, color: 'bg-teal-600' },
  { name: 'Oncology', icon: FlaskConical, color: 'bg-red-700' }
];

const generateId = () => `TX-${Math.floor(1000 + Math.random() * 9000)}`;

const PatientForm: React.FC<PatientFormProps> = ({ onPatientAdded, isOnlineAvailable, isOfflineAvailable, onExit }) => {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Other');
  const [patientId, setPatientId] = useState(generateId());
  const [bookingType, setBookingType] = useState<BookingType>('OFFLINE');
  const [language, setLanguage] = useState('English');
  const [department, setDepartment] = useState('General Medicine');
  const [symptoms, setSymptoms] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [assignedId, setAssignedId] = useState('');

  const t = I18N[language] || I18N.English;

  const handleVoiceTranscription = (text: string) => {
    setSymptoms(prev => prev ? `${prev} ${text}` : text);
  };

  const handleSubmit = async () => {
    if (!name || !age || !symptoms) return;

    setIsAnalyzing(true);
    try {
      const triage = await performTriage(symptoms, parseInt(age), gender, language);
      setAssignedId(patientId);
      
      const newPatient: Patient = {
        id: patientId,
        name,
        age: parseInt(age),
        gender,
        preferredLanguage: language,
        symptoms,
        department,
        arrivalTime: new Date(),
        urgency: triage.urgency,
        score: triage.score,
        status: 'waiting',
        triageNotes: triage.reasoning,
        bookingType
      };

      onPatientAdded(newPatient);
      setShowSuccess(true);
    } catch (err) {
      console.error("Submission error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (showSuccess) {
    return (
      <div className="bg-white rounded-[3rem] p-12 text-center shadow-2xl border border-emerald-100 animate-in zoom-in-95 duration-500 relative">
        <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl">
          <CheckCircle2 size={56} />
        </div>
        <h2 className="text-3xl font-black text-slate-800">{t.successTitle}</h2>
        <div className="mt-6 inline-block px-8 py-4 bg-slate-900 text-white rounded-[2rem] shadow-xl">
           <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60 mb-1">Queue ID</p>
           <p className="text-4xl font-mono font-black">{assignedId}</p>
        </div>
        <p className="text-slate-500 mt-6 text-lg max-w-md mx-auto">{t.successSubtitle}</p>
        <button onClick={onExit} className="mt-10 px-8 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all">
          {t.exit}
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-100 transition-all duration-500 min-h-[600px] flex flex-col">
      <div className="p-10 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-64 h-64 bg-blue-600/20 rounded-full blur-3xl" />
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-600 rounded-2xl shadow-xl">
              <ClipboardCheck size={32} />
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tight uppercase leading-none">{t.title}</h2>
              <div className="flex items-center gap-2 text-blue-400 text-[10px] font-bold uppercase tracking-widest mt-2">
                <Sparkles size={12} /> {language} Engine Active
              </div>
            </div>
          </div>
          <div className="px-5 py-2 bg-white/10 rounded-full text-[10px] font-black uppercase tracking-widest">
            {t.step} {step} {t.of} 3
          </div>
        </div>
        {/* Progress Bar */}
        <div className="absolute bottom-0 left-0 h-1.5 bg-blue-600 transition-all duration-500" style={{ width: `${(step/3) * 100}%` }} />
      </div>

      <div className="p-10 flex-1 flex flex-col overflow-y-auto no-scrollbar">
        {step === 1 && (
          <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-500 flex-1 flex flex-col">
            <div className="text-center space-y-2 mb-4">
               <h3 className="text-3xl font-black text-slate-800 tracking-tight">{t.greeting}</h3>
               <p className="text-slate-400 text-sm font-medium">Please pick your primary language</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 overflow-y-auto pr-2 scrollbar-hide">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => { setLanguage(lang.id); setStep(2); }}
                  className={`group py-8 px-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-4 text-center ${
                    language === lang.id ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-xl' : 'border-slate-100 text-slate-500 hover:border-blue-200'
                  }`}
                >
                  <span className="text-5xl group-hover:scale-125 transition-transform">{lang.flag}</span>
                  <div>
                    <span className="text-xl font-black block leading-none">{lang.label}</span>
                    <span className="text-[9px] uppercase font-bold tracking-widest opacity-60 mt-2 block">{lang.sub}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8 animate-in slide-in-from-right-8 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <User size={14} className="text-blue-600" /> {t.nameLabel}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Patient Name"
                  className="w-full px-6 py-5 rounded-2xl border-2 border-slate-100 focus:border-blue-600 focus:outline-none transition-all text-lg font-bold bg-white shadow-sm"
                />
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Calendar size={14} className="text-blue-600" /> {t.ageLabel}
                </label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Years"
                  className="w-full px-6 py-5 rounded-2xl border-2 border-slate-100 focus:border-blue-600 focus:outline-none transition-all text-lg font-bold bg-white shadow-sm"
                />
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Users2 size={14} className="text-blue-600" /> {t.genderLabel}
                </label>
                <div className="flex gap-2">
                  {['Male', 'Female', 'Other'].map(g => (
                    <button
                      key={g}
                      onClick={() => setGender(g)}
                      className={`flex-1 py-5 rounded-2xl border-2 font-bold text-sm transition-all ${gender === g ? 'border-blue-600 bg-blue-50 text-blue-600 shadow-md' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Building2 size={14} className="text-blue-600" /> {t.deptLabel}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                {DEPARTMENTS.map((dept) => (
                  <button
                    key={dept.name}
                    onClick={() => setDepartment(dept.name)}
                    className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                      department === dept.name 
                        ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-md' 
                        : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl ${department === dept.name ? dept.color + ' text-white' : 'bg-slate-100 text-slate-300'}`}>
                      <dept.icon size={18} />
                    </div>
                    <span className="text-[8px] font-black uppercase text-center leading-tight whitespace-nowrap">{dept.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-50">
               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Globe size={14} className="text-blue-600" /> {t.modeLabel}
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => setBookingType('ONLINE')}
                  className={`p-6 rounded-[2rem] border-2 text-left transition-all ${bookingType === 'ONLINE' ? 'border-blue-600 bg-blue-50 shadow-lg' : 'border-slate-100 bg-white hover:border-blue-100'}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${bookingType === 'ONLINE' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <Video size={24} />
                    </div>
                    <div>
                      <p className="font-black text-slate-900 leading-none">{t.online}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{t.onlineDesc}</p>
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => setBookingType('OFFLINE')}
                  className={`p-6 rounded-[2rem] border-2 text-left transition-all ${bookingType === 'OFFLINE' ? 'border-emerald-600 bg-emerald-50 shadow-lg' : 'border-slate-100 bg-white hover:border-emerald-100'}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${bookingType === 'OFFLINE' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <MapPin size={24} />
                    </div>
                    <div>
                      <p className="font-black text-slate-900 leading-none">{t.offline}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{t.offlineDesc}</p>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex gap-4 pt-6 mt-auto">
              <button onClick={() => setStep(1)} className="flex-1 py-5 bg-slate-50 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-100 transition-all">{t.back}</button>
              <button 
                onClick={() => setStep(3)} 
                disabled={!name || !age}
                className="flex-[2] py-5 bg-slate-900 text-white rounded-2xl font-black text-lg hover:bg-slate-800 shadow-xl transition-all disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {t.proceed} <ChevronRight size={20} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in slide-in-from-right-8 duration-500 flex-1 flex flex-col">
            <div className="space-y-4 flex-1 flex flex-col">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Activity size={14} className="text-blue-600" /> {t.symptomsLabel}
                </label>
              </div>
              
              <VoiceInput 
                onTranscription={handleVoiceTranscription} 
                isProcessing={isAnalyzing}
                placeholder={`Tell Aria about your pain...`}
                language={language}
              />
              
              <textarea
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                className="w-full flex-1 px-8 py-6 rounded-[2rem] border-2 border-slate-100 focus:border-blue-600 focus:outline-none transition-all text-xl font-bold placeholder:text-slate-200 resize-none bg-white shadow-sm min-h-[150px]"
                placeholder="Type clinical details here..."
              />
            </div>

            <div className="flex gap-4 pt-4">
              <button onClick={() => setStep(2)} disabled={isAnalyzing} className="flex-1 py-5 bg-slate-50 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-[10px]">{t.back}</button>
              <button
                onClick={handleSubmit}
                disabled={!symptoms || isAnalyzing}
                className={`flex-[3] py-6 rounded-[2rem] text-xl font-black flex items-center justify-center gap-4 transition-all shadow-2xl ${
                  !symptoms || isAnalyzing
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-100'
                }`}
              >
                {isAnalyzing ? (
                  <><Loader2 className="animate-spin" /> {t.analyzing}</>
                ) : (
                  <>{t.complete} <Sparkles size={24} /></>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
      <style dangerouslySetInnerHTML={{ __html: `.no-scrollbar::-webkit-scrollbar { display: none; }` }} />
    </div>
  );
};

export default PatientForm;
