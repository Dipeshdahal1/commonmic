// Every word people see in look A, in the four setup languages.
// The headline, intro, popup line, "didn't catch that" and "free uses finished" are Gemini's words, fitted in by Claude.
// Claude wrote the rest. A real speaker must check the Chinese, Hindi and Spanish before launch.
// {name}, {n} and {time} are filled in when shown.
globalThis.VoiceWords ??= (() => {
const NAME = chrome.runtime.getManifest().short_name;     // to change the name, change short_name in manifest.json and the names in _locales
const WORDS = {
  en: {
    name: "{name}", welcome: "Welcome to {name}", settingsTitle: "{name} settings",
    dayNight: "Day or night look", stepLanguage: "Language", stepData: "Your data", stepMic: "Microphone", stepTry: "Try it",
    pitch: "Speak your language,\nwrite like a native",
    intro: "Draft natural English emails, messages, and notes by voice, in the language you speak. Check and edit in the box before inserting into Chrome on your computer.",
    whichLanguage: "Which language do you speak?", next: "Next", back: "Back", setupIn: "Setup in",
    micTitle: "Let it hear you", micText: "Chrome will ask to use your microphone. Choose “Allow while visiting the site”. It only listens after you press start.",
    privacy: "Your computer turns your voice into text. The first time, it downloads a language file (35 to 50 MB) from GitHub. Until that’s ready, or if it can’t run, Chrome sends your voice to Google. The text goes to Anthropic’s Claude to be translated or cleaned up.",
    agreeTitle: "Where your voice and words go", agreeList: "Any names and terms you save in Settings are sent along with the text.", agreeNothing: "It only listens after you press start. Nothing is sent unless you agree.", agree: "I agree", needAgree: "One thing before you start", needAgreeText: "See where your voice and words go", whyAgree: "Read where your voice and words go in the new tab, then start again.",
    allow: "Allow microphone", micBlocked: "Chrome is blocking the microphone. Click the icon to the left of the address bar, then allow the microphone.", noMic: "No microphone found. Plug one in, then try again.",
    tryTitle: "Try it now", trySay: "Press the button and say:", startTalking: "Start talking", stopTalking: "I’m done", tryDone: "That’s it! Now click in any text box and press", finish: "Finish",
    iSpeak: "I speak", settings: "Settings", press: "Press to talk", pressText: "Review before inserting", pressTextNow: "You’ll get natural English", pressTextEn: "You’ll get clean writing",
    listening: "Listening", listeningText: "Press again when you’re done", working: "Writing it in English", workingEn: "Cleaning it up", check: "Ready to check", checkText: "Your English is in the box on the page",
    needMic: "Allow your microphone", needMicText: "You only do this once", cantRun: "It can’t run on this page", cantRunText: "Open a website with a text box, like Gmail", clickBox: "Click in a text box first",
    shortcut: "Shortcut", spoken: "Words spoken", tips: "Things you can say", tipParagraph: "“New paragraph”", tipLine: "“New line”", tipIndent: "“Indent”", tipFix: "“No wait”, then the right word",
    done: "Done", cancel: "Cancel", youSaid: "You said:", putIn: "Put it in (Enter)", discard: "Discard (Esc)", formal: "More formal", formalWorking: "Making it more formal",
    sayAgain: "Say it again", unclear: "I couldn’t make out what you said", unclearText: "Nothing was put in your page. This is what I heard:",
    failed: "I couldn’t reach the translator", failedText: "Your words are safe. Check your internet, then try again.", tryAgain: "Try again", copyWords: "Copy my words",
    limit: "Today’s {n} free AI uses are finished", limitText: "You can translate again {time}, or add your own Anthropic API key in Settings to continue. Your words are safe here:", putInOriginal: "Put in my words",
    limitMonth: "This month’s free translations have run out",
    limitEn: "Today’s {n} free AI uses are finished. This one only has the basics.",
    straightIn: "Skip the check, put it straight in", close: "Close",
    viaServer: "It passes through {name}’s server, which doesn’t save it. To count free uses, the server keeps a scrambled install number and internet address. No account needed.", ownKey: "For now, the AI part needs your own key, added in Settings.",
    micWait: "Getting the microphone ready", allowMicFirst: "Allow the microphone in the new tab, then start again", micFailed: "The microphone couldn’t start. Reload this page and try again.", micStopped: "The microphone stopped.",
    speechOffline: "Chrome’s speech service couldn’t be reached.", noSuchLanguage: "Chrome can’t listen in that language.", otherTab: "{name} started in another tab.",
    nothingHeard: "Didn’t catch that. Move closer to your mic and try again.", onlyFillers: "That was only filler words, so nothing was typed", passwordBox: "{name} stays out of password boxes", chooseShortcut: "Choose a shortcut",
    pasteIt: "I couldn’t type here. Press Ctrl+V to paste it.", copyIt: "I couldn’t type here. Copy your text from this box.", copied: "Copied", copyFailed: "Couldn’t copy",
    basics: "This one only has the basics.", partBasics: "Part of this only has the basics.", failedOther: "I couldn’t translate that", limitNetwork: "Your internet connection has used its free amount for today", nextMonth: "next month",
    whyOff: "AI is turned off in Settings.", whyNoKey: "Add your AI key in Settings.", whyRefused: "Your AI key was refused. Check it in Settings.", whyCredit: "Your AI account is out of credit.", whyBusy: "The AI is busy. Try again in a minute.",
    whyOffline: "Check your internet, then try again.", whyProblem: "The AI had a problem. Try again.", whyTooLong: "It’s too long for one go. Try a shorter part.", whyReload: "Reload this page, then try again.",
    writeIn: "Write in", searchLanguages: "Search languages", checkFirst: "Check before you send. AI can make mistakes.", gettingReady: "Getting this language ready: {n}%. Try again in a minute.", youSaidEn: "You said",
    tabSpeak: "Speak", tabTranslate: "Translate", pasteHere: "Paste or type your text", translateTo: "Translate to", translating: "Translating…", result: "Result", resultHere: "Your translation will be here", copy: "Copy", unclearText2: "I couldn’t translate that. Check the text, then try again.", limitPasted: "You can translate again {time}, or add your own Anthropic API key in Settings. Your text is still here.",
  },
  zh: {
    dayNight: "日间或夜间外观", stepLanguage: "语言", stepData: "你的数据", stepMic: "麦克风", stepTry: "试一试",
    pitch: "说你的语言，\n写出自然英文",
    intro: "用你自己的语言口述，生成自然的英文邮件、消息和笔记。插入电脑版 Chrome 前，可在文本框中查看和修改。",
    whichLanguage: "你说哪种语言？", next: "下一步", back: "返回", setupIn: "设置语言",
    micTitle: "让它听到你的声音", micText: "Chrome 会请求使用麦克风，请点击“允许”。只有在你按下开始后，它才会听。",
    privacy: "你的电脑会把你的语音转成文字。第一次会从 GitHub 下载一个语言文件（35 到 50 MB）。在它准备好之前，或者运行不了时，Chrome 会把你的语音发给 Google。文字会发给 Anthropic 的 Claude 来翻译或整理。",
    agreeTitle: "你的声音和文字会发送到哪里", agreeList: "你在设置中保存的名字和词语，会和文字一起发送。", agreeNothing: "只有在你按下开始后，它才会听。你同意之前，不会发送任何内容。", agree: "我同意", needAgree: "开始前请先看一下", needAgreeText: "了解你的声音和文字会发送到哪里", whyAgree: "请在新标签页中了解你的声音和文字会发送到哪里，然后重新开始。",
    allow: "允许使用麦克风", micBlocked: "Chrome 阻止了麦克风。请点击地址栏左侧的图标，然后允许使用麦克风。", noMic: "没有找到麦克风。请接上麦克风后再试。",
    tryTitle: "现在试一试", trySay: "按下按钮，然后说：", startTalking: "开始说话", stopTalking: "说完了", tryDone: "成功了！以后点击任意输入框，然后按", finish: "完成",
    iSpeak: "我说", settings: "设置", press: "按下开始说话", pressText: "插入前可检查修改", pressTextNow: "你会得到自然的英文", pressTextEn: "你会得到通顺的文字",
    listening: "正在听", listeningText: "说完后再按一次", working: "正在写成英文", workingEn: "正在整理", check: "请检查", checkText: "英文已显示在网页上的框里",
    needMic: "请允许使用麦克风", needMicText: "只需设置一次", cantRun: "无法在此页面使用", cantRunText: "请打开有输入框的网站，例如 Gmail", clickBox: "请先点击一个输入框",
    shortcut: "快捷键", spoken: "已说字数", tips: "你可以说的指令", tipParagraph: "“New paragraph”（新段落）", tipLine: "“New line”（换行）", tipIndent: "“Indent”（缩进）", tipFix: "说错了？说“不对”，再说正确的",
    done: "说完了", cancel: "取消", youSaid: "你说的是：", putIn: "填入 (Enter)", discard: "丢弃 (Esc)", formal: "更正式", formalWorking: "正在改得更正式",
    sayAgain: "再说一次", unclear: "我没听清你说的话", unclearText: "没有填入任何内容。我听到的是：",
    failed: "无法连接翻译服务", failedText: "你的话还在。请检查网络，然后重试。", tryAgain: "重试", copyWords: "复制我的原话",
    limit: "今天的 {n} 次免费 AI 使用已用完", limitText: "{time} 可以继续翻译，也可以在设置中添加你自己的 Anthropic API 密钥继续使用。你的话还在这里：", putInOriginal: "填入我的原话",
    limitMonth: "本月的免费翻译已用完",
    limitEn: "今天的 {n} 次免费 AI 使用已用完。这次只做了基本整理。",
    straightIn: "跳过检查，直接填入", close: "关闭",
    viaServer: "文字会经过 {name} 的服务器，但不会被保存。为了统计免费次数，服务器会保留加密处理后的安装编号和网络地址。无需注册账号。", ownKey: "目前 AI 功能需要你自己的密钥，请在设置中添加。",
    micWait: "正在准备麦克风", allowMicFirst: "请在新标签页中允许使用麦克风，然后重新开始", micFailed: "麦克风无法启动。请刷新页面后重试。", micStopped: "麦克风已停止。",
    speechOffline: "无法连接 Chrome 的语音服务。", noSuchLanguage: "Chrome 无法识别这种语言。", otherTab: "{name} 已在另一个标签页中启动。",
    nothingHeard: "没听清楚。请靠近麦克风再试一次。", onlyFillers: "只听到语气词，所以没有填入内容", passwordBox: "{name} 不会在密码框中使用", chooseShortcut: "设置快捷键",
    pasteIt: "无法在这里填入。请按 Ctrl+V 粘贴。", copyIt: "无法在这里填入。请从框中复制文字。", copied: "已复制", copyFailed: "复制失败",
    basics: "这次只做了基本整理。", partBasics: "其中一部分只做了基本整理。", failedOther: "无法翻译这段话", limitNetwork: "你的网络今天的免费次数已用完", nextMonth: "下个月",
    whyOff: "AI 已在设置中关闭。", whyNoKey: "请在设置中添加 AI 密钥。", whyRefused: "你的 AI 密钥无效，请在设置中检查。", whyCredit: "你的 AI 账户余额不足。", whyBusy: "AI 正忙，请稍后重试。",
    whyOffline: "请检查网络，然后重试。", whyProblem: "AI 出了问题，请重试。", whyTooLong: "内容太长，请分段说。", whyReload: "请刷新页面后重试。",
    writeIn: "写成", searchLanguages: "搜索语言", checkFirst: "发送前请先检查。AI 可能会出错。", gettingReady: "正在准备该语言：{n}%。请过一分钟再试。", youSaidEn: "你说的是",
    tabSpeak: "说话", tabTranslate: "翻译", pasteHere: "粘贴或输入文字", translateTo: "翻译成", translating: "正在翻译…", result: "结果", resultHere: "译文会显示在这里", copy: "复制", unclearText2: "无法翻译这段文字。请检查后重试。", limitPasted: "{time} 可以继续翻译，也可以在设置中添加你自己的 Anthropic API 密钥。你的文字还在这里。",
  },
  hi: {
    dayNight: "दिन या रात वाला रूप", stepLanguage: "भाषा", stepData: "आपका डेटा", stepMic: "माइक्रोफ़ोन", stepTry: "आज़माएँ",
    pitch: "अपनी भाषा में बोलें,\nस्वाभाविक अंग्रेज़ी लिखें",
    intro: "अपनी भाषा में बोलकर स्वाभाविक अंग्रेज़ी ईमेल, संदेश और नोट्स बनाएँ। कंप्यूटर पर Chrome में डालने से पहले बॉक्स में जाँचें और बदलें।",
    whichLanguage: "आप कौन-सी भाषा बोलते हैं?", next: "आगे", back: "वापस", setupIn: "सेटअप की भाषा",
    micTitle: "माइक्रोफ़ोन चालू करें", micText: "Chrome माइक्रोफ़ोन की अनुमति माँगेगा। “अनुमति दें” पर क्लिक करें। यह तभी सुनता है जब आप शुरू करते हैं।",
    privacy: "आपका कंप्यूटर आपकी आवाज़ को टेक्स्ट में बदलता है। पहली बार, यह GitHub से एक भाषा फ़ाइल (35 से 50 MB) डाउनलोड करता है। जब तक वह तैयार न हो, या अगर वह चल न पाए, Chrome आपकी आवाज़ Google को भेजता है। टेक्स्ट अनुवाद या सुधार के लिए Anthropic के Claude को जाता है।",
    agreeTitle: "आपकी आवाज़ और शब्द कहाँ जाते हैं", agreeList: "सेटिंग में सेव किए गए नाम और शब्द भी टेक्स्ट के साथ भेजे जाते हैं।", agreeNothing: "यह तभी सुनता है जब आप शुरू करते हैं। आपकी सहमति के बिना कुछ नहीं भेजा जाता।", agree: "मैं सहमत हूँ", needAgree: "शुरू करने से पहले एक बात", needAgreeText: "देखें कि आपकी आवाज़ और शब्द कहाँ जाते हैं", whyAgree: "नए टैब में पढ़ें कि आपकी आवाज़ और शब्द कहाँ जाते हैं, फिर दोबारा शुरू करें।",
    allow: "माइक्रोफ़ोन की अनुमति दें", micBlocked: "Chrome ने माइक्रोफ़ोन रोका हुआ है। पता बार के बाईं ओर वाले आइकन पर क्लिक करके अनुमति दें।", noMic: "कोई माइक्रोफ़ोन नहीं मिला। माइक्रोफ़ोन लगाकर फिर कोशिश करें।",
    tryTitle: "अभी आज़माएँ", trySay: "बटन दबाएँ और बोलें:", startTalking: "बोलना शुरू करें", stopTalking: "हो गया", tryDone: "बस इतना ही! अब किसी भी टेक्स्ट बॉक्स में क्लिक करें और दबाएँ", finish: "पूरा करें",
    iSpeak: "मेरी भाषा", settings: "सेटिंग", press: "बोलने के लिए दबाएँ", pressText: "डालने से पहले जाँचें", pressTextNow: "आपको स्वाभाविक अंग्रेज़ी मिलेगी", pressTextEn: "आपको साफ़ लिखा हुआ टेक्स्ट मिलेगा",
    listening: "सुन रहा है", listeningText: "बोल लेने के बाद फिर दबाएँ", working: "अंग्रेज़ी में लिखा जा रहा है", workingEn: "टेक्स्ट ठीक किया जा रहा है", check: "जाँच के लिए तैयार", checkText: "आपकी अंग्रेज़ी पेज के बॉक्स में है",
    needMic: "माइक्रोफ़ोन की अनुमति दें", needMicText: "यह सिर्फ़ एक बार करना है", cantRun: "यह इस पेज पर नहीं चल सकता", cantRunText: "Gmail जैसी कोई वेबसाइट खोलें जिसमें टेक्स्ट बॉक्स हो", clickBox: "पहले किसी टेक्स्ट बॉक्स में क्लिक करें",
    shortcut: "शॉर्टकट", spoken: "बोले गए शब्द", tips: "आप क्या बोल सकते हैं", tipParagraph: "“New paragraph” (नया पैराग्राफ़)", tipLine: "“New line” (नई लाइन)", tipIndent: "“Indent” (इंडेंट)", tipFix: "ग़लत बोल दिया? “नहीं नहीं” कहकर सही शब्द बोलें",
    done: "हो गया", cancel: "रद्द करें", youSaid: "आपने कहा:", putIn: "डालें (Enter)", discard: "हटाएँ (Esc)", formal: "और औपचारिक", formalWorking: "और औपचारिक बनाया जा रहा है",
    sayAgain: "फिर से बोलें", unclear: "आपकी बात साफ़ सुनाई नहीं दी", unclearText: "पेज में कुछ नहीं डाला गया। यह सुनाई दिया:",
    failed: "अनुवाद सेवा से संपर्क नहीं हो पाया", failedText: "आपके शब्द सुरक्षित हैं। इंटरनेट जाँचें और फिर कोशिश करें।", tryAgain: "फिर कोशिश करें", copyWords: "मेरे शब्द कॉपी करें",
    limit: "आज के {n} मुफ़्त AI उपयोग पूरे हो गए", limitText: "आप {time} फिर अनुवाद कर सकते हैं, या जारी रखने के लिए सेटिंग में अपनी Anthropic API कुंजी जोड़ें। आपके शब्द यहाँ सुरक्षित हैं:", putInOriginal: "मेरे शब्द डालें",
    limitMonth: "इस महीने के मुफ़्त अनुवाद पूरे हो गए",
    limitEn: "आज के {n} मुफ़्त AI उपयोग पूरे हो गए। इस बार सिर्फ़ बुनियादी सुधार हुआ है।",
    straightIn: "बिना जाँचे सीधे डालें", close: "बंद करें",
    viaServer: "यह {name} के सर्वर से होकर जाता है, जो इसे सेव नहीं करता। मुफ़्त इस्तेमाल गिनने के लिए सर्वर इंस्टॉल नंबर और इंटरनेट पता बदले हुए रूप में रखता है। कोई अकाउंट नहीं चाहिए।", ownKey: "अभी AI वाले हिस्से के लिए आपकी अपनी कुंजी चाहिए, जो सेटिंग में जोड़ी जाती है।",
    micWait: "माइक्रोफ़ोन तैयार हो रहा है", allowMicFirst: "नए टैब में माइक्रोफ़ोन की अनुमति दें, फिर दोबारा शुरू करें", micFailed: "माइक्रोफ़ोन शुरू नहीं हो पाया। यह पेज फिर से लोड करके दोबारा कोशिश करें।", micStopped: "माइक्रोफ़ोन रुक गया।",
    speechOffline: "Chrome की आवाज़ पहचानने वाली सेवा से संपर्क नहीं हो पाया।", noSuchLanguage: "Chrome उस भाषा में नहीं सुन सकता।", otherTab: "{name} दूसरे टैब में शुरू हो गया।",
    nothingHeard: "आवाज़ साफ़ नहीं सुनी। माइक के पास आकर फिर कोशिश करें।", onlyFillers: "सिर्फ़ “उम्म” जैसे शब्द थे, इसलिए कुछ नहीं लिखा गया", passwordBox: "{name} पासवर्ड बॉक्स में काम नहीं करता", chooseShortcut: "शॉर्टकट चुनें",
    pasteIt: "यहाँ लिखा नहीं जा सका। पेस्ट करने के लिए Ctrl+V दबाएँ।", copyIt: "यहाँ लिखा नहीं जा सका। अपना टेक्स्ट इस बॉक्स से कॉपी करें।", copied: "कॉपी हो गया", copyFailed: "कॉपी नहीं हो पाया",
    basics: "इस बार सिर्फ़ बुनियादी सुधार हुआ है।", partBasics: "इसके कुछ हिस्से में सिर्फ़ बुनियादी सुधार हुआ है।", failedOther: "इसका अनुवाद नहीं हो पाया", limitNetwork: "आपके इंटरनेट कनेक्शन की आज की मुफ़्त सीमा पूरी हो गई", nextMonth: "अगले महीने",
    whyOff: "सेटिंग में AI बंद है।", whyNoKey: "सेटिंग में अपनी AI कुंजी जोड़ें।", whyRefused: "आपकी AI कुंजी नहीं चली। उसे सेटिंग में जाँचें।", whyCredit: "आपके AI अकाउंट का क्रेडिट खत्म हो गया है।", whyBusy: "AI अभी व्यस्त है। एक मिनट बाद फिर कोशिश करें।",
    whyOffline: "इंटरनेट जाँचें और फिर कोशिश करें।", whyProblem: "AI में कोई दिक्कत आ गई। फिर कोशिश करें।", whyTooLong: "एक बार के लिए यह बहुत लंबा है। छोटा हिस्सा आज़माएँ।", whyReload: "यह पेज फिर से लोड करके दोबारा कोशिश करें।",
    writeIn: "इसमें लिखें", searchLanguages: "भाषा खोजें", checkFirst: "भेजने से पहले जांच लें। AI गलती कर सकता है।", gettingReady: "यह भाषा तैयार हो रही है: {n}%। एक मिनट में फिर कोशिश करें।", youSaidEn: "आपने कहा",
    tabSpeak: "बोलें", tabTranslate: "अनुवाद", pasteHere: "टेक्स्ट यहाँ पेस्ट या टाइप करें", translateTo: "इसमें अनुवाद करें", translating: "अनुवाद हो रहा है…", result: "नतीजा", resultHere: "आपका अनुवाद यहाँ दिखेगा", copy: "कॉपी करें", unclearText2: "इसका अनुवाद नहीं हो पाया। टेक्स्ट जाँचें, फिर कोशिश करें।", limitPasted: "आप {time} फिर अनुवाद कर सकते हैं, या सेटिंग में अपनी Anthropic API कुंजी जोड़ सकते हैं। आपका टेक्स्ट अभी भी यहाँ है।",
  },
  es: {
    dayNight: "Aspecto de día o de noche", stepLanguage: "Idioma", stepData: "Tus datos", stepMic: "Micrófono", stepTry: "Pruébalo",
    pitch: "Habla tu idioma,\nescribe como un nativo",
    intro: "Redacta correos, mensajes y notas en inglés natural hablando en tu idioma. Revisa y edita en el cuadro antes de insertar en Chrome en tu computadora.",
    whichLanguage: "¿Qué idioma hablas?", next: "Siguiente", back: "Atrás", setupIn: "Configurar en",
    micTitle: "Deja que te escuche", micText: "Chrome te pedirá usar el micrófono. Haz clic en Permitir. Solo escucha después de que pulses empezar.",
    privacy: "Tu computadora convierte tu voz en texto. La primera vez, descarga un archivo de idioma (de 35 a 50 MB) de GitHub. Hasta que esté listo, o si no puede funcionar, Chrome envía tu voz a Google. El texto va a Claude, de Anthropic, para traducirlo o corregirlo.",
    agreeTitle: "Adónde van tu voz y tus palabras", agreeList: "Los nombres y términos que guardes en Ajustes se envían junto con el texto.", agreeNothing: "Solo escucha después de que pulses empezar. No se envía nada si no aceptas.", agree: "Acepto", needAgree: "Una cosa antes de empezar", needAgreeText: "Mira adónde van tu voz y tus palabras", whyAgree: "Lee en la pestaña nueva adónde van tu voz y tus palabras, y empieza otra vez.",
    allow: "Permitir micrófono", micBlocked: "Chrome está bloqueando el micrófono. Haz clic en el icono a la izquierda de la barra de direcciones y permite el micrófono.", noMic: "No se encontró ningún micrófono. Conecta uno e inténtalo de nuevo.",
    tryTitle: "Pruébalo ahora", trySay: "Pulsa el botón y di:", startTalking: "Empezar a hablar", stopTalking: "Ya terminé", tryDone: "¡Listo! Ahora haz clic en cualquier cuadro de texto y pulsa", finish: "Terminar",
    iSpeak: "Hablo", settings: "Ajustes", press: "Pulsa para hablar", pressText: "Revisa antes de insertar", pressTextNow: "Obtendrás un inglés natural", pressTextEn: "Obtendrás un texto limpio",
    listening: "Escuchando", listeningText: "Pulsa otra vez cuando termines", working: "Escribiéndolo en inglés", workingEn: "Corrigiendo el texto", check: "Listo para revisar", checkText: "Tu inglés está en el cuadro de la página",
    needMic: "Permite el micrófono", needMicText: "Solo se hace una vez", cantRun: "No funciona en esta página", cantRunText: "Abre un sitio con un cuadro de texto, como Gmail", clickBox: "Primero haz clic en un cuadro de texto",
    shortcut: "Atajo", spoken: "Palabras dichas", tips: "Cosas que puedes decir", tipParagraph: "“New paragraph” (párrafo nuevo)", tipLine: "“New line” (línea nueva)", tipIndent: "“Indent” (sangría)", tipFix: "¿Te equivocaste? Di “no, perdón” y la palabra correcta",
    done: "Listo", cancel: "Cancelar", youSaid: "Dijiste:", putIn: "Insertar (Enter)", discard: "Descartar (Esc)", formal: "Más formal", formalWorking: "Haciéndolo más formal",
    sayAgain: "Dilo otra vez", unclear: "No entendí lo que dijiste", unclearText: "No se insertó nada en tu página. Esto es lo que oí:",
    failed: "No se pudo conectar con el traductor", failedText: "Tus palabras están a salvo. Revisa tu internet e inténtalo de nuevo.", tryAgain: "Intentar de nuevo", copyWords: "Copiar mis palabras",
    limit: "Usaste tus {n} usos gratuitos de IA de hoy", limitText: "Puedes volver a traducir {time}, o añade tu propia clave API de Anthropic en Ajustes para continuar. Tus palabras están a salvo aquí:", putInOriginal: "Insertar mis palabras",
    limitMonth: "Se acabaron las traducciones gratis de este mes",
    limitEn: "Usaste tus {n} usos gratuitos de IA de hoy. Este texto solo tiene lo básico.",
    straightIn: "Insertar directo, sin revisar", close: "Cerrar",
    viaServer: "Pasa por el servidor de {name}, que no lo guarda. Para contar los usos gratis, el servidor guarda codificados un número de instalación y tu dirección de internet. No necesitas una cuenta.", ownKey: "Por ahora, la parte de IA necesita tu propia clave, que se agrega en Ajustes.",
    micWait: "Preparando el micrófono", allowMicFirst: "Permite el micrófono en la pestaña nueva y empieza otra vez", micFailed: "El micrófono no pudo iniciarse. Recarga esta página e inténtalo de nuevo.", micStopped: "El micrófono se detuvo.",
    speechOffline: "No se pudo conectar con el servicio de voz de Chrome.", noSuchLanguage: "Chrome no puede escuchar en ese idioma.", otherTab: "{name} se inició en otra pestaña.",
    nothingHeard: "No te escuché bien. Acércate al micrófono e inténtalo de nuevo.", onlyFillers: "Solo eran muletillas, así que no se escribió nada", passwordBox: "{name} no entra en cuadros de contraseña", chooseShortcut: "Elegir un atajo",
    pasteIt: "No pude escribir aquí. Pulsa Ctrl+V para pegarlo.", copyIt: "No pude escribir aquí. Copia tu texto de este cuadro.", copied: "Copiado", copyFailed: "No se pudo copiar",
    basics: "Esta solo tiene lo básico.", partBasics: "Una parte solo tiene lo básico.", failedOther: "No pude traducir eso", limitNetwork: "Tu conexión a internet ya usó su cantidad gratis de hoy", nextMonth: "el próximo mes",
    whyOff: "La IA está desactivada en Ajustes.", whyNoKey: "Agrega tu clave de IA en Ajustes.", whyRefused: "Tu clave de IA fue rechazada. Revísala en Ajustes.", whyCredit: "Tu cuenta de IA se quedó sin crédito.", whyBusy: "La IA está ocupada. Inténtalo de nuevo en un minuto.",
    whyOffline: "Revisa tu internet e inténtalo de nuevo.", whyProblem: "La IA tuvo un problema. Inténtalo de nuevo.", whyTooLong: "Es demasiado largo para hacerlo de una vez. Prueba con una parte más corta.", whyReload: "Recarga esta página e inténtalo de nuevo.",
    writeIn: "Escribir en", searchLanguages: "Buscar idiomas", checkFirst: "Revísalo antes de enviar. La IA puede equivocarse.", gettingReady: "Preparando este idioma: {n}%. Prueba en un minuto.", youSaidEn: "Dijiste",
    tabSpeak: "Hablar", tabTranslate: "Traducir", pasteHere: "Pega o escribe tu texto", translateTo: "Traducir a", translating: "Traduciendo…", result: "Resultado", resultHere: "Tu traducción aparecerá aquí", copy: "Copiar", unclearText2: "No pude traducirlo. Revisa el texto y prueba otra vez.", limitPasted: "Puedes volver a traducir {time}, o añadir tu propia clave API de Anthropic en Ajustes. Tu texto sigue aquí.",
  },
};
// The languages people can speak, in the order shown. "en" means clean-up only, no translation.
// Only these four have samples and commands. The rest come from languages.js, which web pages don't load.
const FIRST_FOUR = {
  zh: { own: "中文", english: "Mandarin", code: "cmn-Hans-CN", sample: "作业能不能晚两天交？", commands: ["“另起一段”", "“换行”", "“不对”，再说正确的"], result: "Could I turn in the assignment two days late?" },
  hi: { own: "हिन्दी", english: "Hindi", code: "hi-IN", sample: "क्या असाइनमेंट दो दिन देर से जमा हो सकता है?", commands: ["“नया पैराग्राफ”", "“नई लाइन”", "“नहीं”, फिर सही शब्द"], result: "Can the assignment be turned in two days late?" },
  es: { own: "Español", english: "Spanish", code: "es-US", sample: "¿Puedo entregar la tarea dos días tarde?", commands: ["“Punto y aparte”", "“Nueva línea”", "“No, perdón”, y luego la palabra correcta"], result: "Can I turn in the assignment two days late?" },
  en: { own: "English", english: "Clean-up", code: "en-US", sample: "Um, could I turn it in Monday, no wait, Tuesday?", result: "Could I turn it in Tuesday?" },
};
const SPOKEN = typeof LANGUAGES === "undefined" ? FIRST_FOUR : Object.fromEntries(CAN_SPEAK.map((id) => {
  const code = codeFor(id, "en-US");
  const { own, english, rtl = false } = LANGUAGES[code];
  return [id, { ...FIRST_FOUR[id], own, english, code, rtl }];
}));
function say(key, ui = "en", fill = {}) {
  const text = WORDS[ui]?.[key] ?? WORDS.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (all, name) => ({ name: NAME, ...fill })[name] ?? all);
}
// Fill every [data-say] with its words, and [data-say-label] as the name for screen readers.
function speakPage(root, ui, fill) {
  for (const el of root.querySelectorAll("[data-say]")) el.textContent = say(el.dataset.say, ui, fill);
  for (const el of root.querySelectorAll("[data-say-label]")) el.setAttribute("aria-label", say(el.dataset.sayLabel, ui, fill));
}
// Show only the parts whose data-when lists this state.
function showState(root, state) {
  root.dataset.state = state;
  for (const el of root.querySelectorAll("[data-when]")) el.hidden = !el.dataset.when.split(" ").includes(state);
}
function drawBars(el) {
  const heights = [.5, .8, 1, .7, .45];
  el.replaceChildren(...heights.map((height) => { const bar = document.createElement("i"); bar.style.setProperty("--h", height); return bar; }));
}
// The shortcut comes from Chrome, because people can change it.
function drawKeys(el, shortcut, ui) {
  if (shortcut) return el.replaceChildren(...shortcut.split("+").map((key) => Object.assign(document.createElement("kbd"), { textContent: key })));
  const link = Object.assign(document.createElement("button"), { className: "link", textContent: say("chooseShortcut", ui) });
  link.onclick = () => chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
  el.replaceChildren(link);
}
// Free uses come back at midnight Eastern. This says when that is where the person lives.
function resetTime(ui, now = new Date()) {
  const eastern = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", hour: "numeric", minute: "numeric" }).formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  const reset = new Date(now.getTime() + (1440 - eastern.hour * 60 - eastern.minute) * 60000);
  const day = new Intl.RelativeTimeFormat(ui, { numeric: "auto" }).format(reset.getDate() === now.getDate() ? 0 : 1, "day");
  const time = new Intl.DateTimeFormat(ui, { hour: "numeric", minute: "2-digit" }).format(reset);
  return ui === "en" ? `${day} at ${time}` : `${day} ${time}`;
}
// Why the AI didn't do its part, in words. The reasons are listed in cleanup.js.
function explain({ why, limit, partly }, ui) {
  if (!why) return "";
  if (why === "daily") return say("limitEn", ui, { n: limit });
  const basics = say(partly ? "partBasics" : "basics", ui);
  const reason = { network: "limitNetwork", monthly: "limitMonth" }[why] ?? `why${why}`;
  return `${basics} ${say(reason, ui)}`;
}
// Day, night, or whatever the computer uses. "el" is the page, or the box on a web page.
function followTheme(el) {
  const wear = (theme) => { el.style.colorScheme = theme === "light" || theme === "dark" ? theme : "light dark"; };
  chrome.storage.local.get("theme").then(({ theme }) => wear(theme));
  chrome.storage.onChanged.addListener(({ theme }) => { if (theme) wear(theme.newValue); });
}
function switchTheme() {
  const now = document.documentElement.style.colorScheme;
  const dark = now === "dark" || (now !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  return chrome.storage.local.set({ theme: dark ? "light" : "dark" });
}
return { followTheme, switchTheme, NAME, SPOKEN, say, speakPage, showState, drawBars, drawKeys, resetTime, explain };
})();
