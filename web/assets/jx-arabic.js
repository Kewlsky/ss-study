/* ZENO and Arabic (loaded after jx-intent.js). Everything runs on the device: no translator, no AI.
   1. Understanding: Egyptian Arabic, and Arabic mixed with English terms, become the same request in English (fromArabic), so every
      command and question works as before. Arabic typed in English letters (Franco) is left out: the owner doesn't want it.
   2. Explaining: each card, disease, organism and drug has its own explanation in Egyptian Arabic with the English exam terms
      kept (content/jarvis/ar/*.txt → assets/know-ar.js). "explain this in arabic", "peptic ulcer بالعربي", or Arabic mode.
   3. My short lines ("Opening The stomach.") in Arabic when you talk to me in Arabic. Quizzes and exams stay in English, like the exam. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX || !JX.think) return;
  var H = C.H, esc = C.esc, cfg = JX.cfg;
  var AR = /[\u0600-\u06FF]/;
  var turn = { typed: false, ask: false, t: 0 };   // this message: typed in Arabic? asked for Arabic ("بالعربي")?
  var last = null;   // the last thing explained in Arabic: {key, t}

  /* ---------- 1. Arabic → the request in English ---------- */
  function nz(s) {   // one spelling: أإآ → ا, ى → ي, ة → ه, no vowels marks, Arabic digits → 1 2 3
    return String(s || '').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }).replace(/[؟?!،,؛;:."'’()«»]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  var AR_ASK = /(?:^| )(?:ب|بال|بل|في )?(?:ال)?(?:عربي|عربيه|مصري|عاميه)(?= |$)/, EN_ASK = /(?:^| )(?:ب|بال|بل|في )?(?:ال)?(?:انجليزي|انجلش|انجليش|انكليزي)(?= |$)/;
  // questions about ZENO himself, any wording → the English question jx-intent.js / jx-self.js answer. (?:P) = "هو إنت"
  var P = '(?:(?:هو|هي|طب|طيب|بس|و|يعني) )*(?:(?:انت|انتي|حضرتك) )?', YOU = '(?:(?:هو|طب|طيب|بس|و|يعني) )*(?:انت|انتي|حضرتك) ', NAME = '(?:زينو|زنو|zeno)', END = '(?: (?:بالظبط|بالضبط|اصلا|بجد|بقي|دلوقتي|كده|ده|يا (?:زينو|zeno|معلم|باشا|صاحبي|عم|برنس)|زينو|zeno))*$';
  var SELF = [
    ['(?:هي |هو )?(?:فين|وريني|افتح|افتحلي|هات|هاتلي|ايه|عايز|عندك)(?: هي)? (?:ال ?)?(?:modes?|مودات|مودز|اوضاع)(?: (?:بتاعتك|بتاعتي|اللي عندك|راحت))?|(?:ال ?)?(?:modes|مودات|مودز) (?:فين|راحت فين)|(?:ازاي )?(?:اغير|غير|نغير) (?:ال ?)?(?:mode|مود)', 'show me the modes'],
    ['(?:فين|وريني|افتح|افتحلي) (?:ال ?)?(?:شات|شاتات|محادثات|chats?)(?: (?:بتاعتي|القديمه|القديم))*', 'where are my chats'], ['فين (?:ال ?)?(?:اعدادات|settings)(?: بتاعتك)?', 'where are the settings'], ['فين (?:ال ?)?(?:داشبورد|dashboard)', 'where is the dashboard'],
    ['(?:يعني ايه|ايه معني|معني|ايه يعني|معناه ايه) (?:كلمه |اسم )?(?:' + NAME + '|اسمك)|(?:كلمه |اسم )?(?:' + NAME + '|اسمك)(?: ده)? (?:يعني|معناه|معناها|اختصار)(?: ل)?(?: ايه)?|(?:ليه|اشمعني)(?: اسمك)? ' + NAME, 'what does your name stand for'],
    ['(?:فين جارفيس|جارفيس (?:راح )?فين)', 'where is jarvis'], [P + '(?:مش )?(?:كنت )?(?:اسمك )?جارفيس', 'are you jarvis'], ['(?:ليه (?:غيرت|غيروا) اسمك|(?:اسمك )?اتغير(?: اسمك)? ليه|غيرت اسمك ليه)', 'why did you change your name'],
    ['مين ' + NAME + '|' + P + 'مين|' + YOU + 'ايه|مين (?:انت|معايا|بيكلمني)|(?:عرفني|كلمني|احكيلي|قولي|حدثني)(?: (?:اكتر|شويه|حاجه))* (?:عليك|عن نفسك|بنفسك|عنك|عن روحك)', 'who are you'],
    ['(?:انا )?(?:اسمي ايه|مين انا|انا مين)|' + P + '(?:تعرف|عارف|بتعرف|عارفني|تعرفني|فاكر)(?: (?:اسمي|انا مين|مين انا|اسمي ايه))?', 'do you know my name'],
    [P + '(?:بتعمل ايه (?:دلوقتي|حاليا)|بتهبب ايه|بتفكر في ايه)', 'what are you doing'],
    [P + '(?:(?:مش بتعرف|مبتعرفش|متعرفش|متقدرش|مش بتقدر|مش هتعرف|مش تقدر) (?:تعمل(?:ه|ها)?|تجاوب)(?: ايه)?)|ايه (?:اللي|الحاجات اللي) (?:متقدرش|مش بتعرف|مبتعرفش|مش بتقدر|متعرفش|مش هتعرف) (?:تعمله|تعملها)|(?:ايه )?(?:عيوبك|نقط ضعفك انت)(?: ايه)?', 'what cant you do'],
    [P + '(?:بتعمل|تقدر تعمل|بتعرف تعمل|ممكن تعمل|تعرف تعمل|هتعمل|بتقدر تعمل|بتفيد|تفيدني|بتفيدني)(?:لي|لنا|ني)?(?: في)? ايه(?: (?:تاني|كمان))?|' + P + '(?:تقدر |ممكن |بت|هت|ت)?(?:ساعدني|تساعدني|بتساعدني|هتساعدني)(?: (?:في|ب))? ?(?:ازاي|ايه)|(?:ايه )?(?:فايدتك|وظيفتك|شغلتك|شغلك|لازمتك|مميزاتك|امكانياتك|قدراتك|مهاراتك)(?: ايه)?|ايه اللي (?:تقدر|بتعرف|ممكن) تعمله', 'what can you do'],
    [P + '(?:تقدر |ممكن |هت|بت)?(?:تساعدني|ساعدني|بتساعدني|هتساعدني)(?: .{0,24})?', 'can you help me study'],
    ['(?:ازاي )?(?:استخدمك|استعملك|اكلمك|اتعامل معاك|اشغلك|ابدا معاك)(?: ازاي)?|(?:ممكن |اقدر )?(?:اسالك|اقولك|اطلب منك|اسال)(?: (?:في|عن|علي))? (?:ايه|انهي حاجات)', 'how do i use you'],
    ['(?:مين )?(?:اللي )?(?:عملك|صممك|برمجك|صنعك|خلقك|عاملك|اخترعك|طورك)|مين (?:اللي )?(?:عملك|صممك|برمجك|صنعك|خلقك|عاملك|اخترعك|طورك|وراك|صاحبك|مطورك|المطور بتاعك|المبرمج بتاعك)', 'who made you'],
    [P + '(?:احسن|اذكي|افضل) من .+|(?:ايه )?(?:ال)?فرق (?:بينك|ما بينك) (?:وبين|و) .+|(?:ليه|اشمعني) (?:استخدمك|اسالك)(?: انت)?', 'are you better than chatgpt'],
    [P + '(?:شات جي بي تي|شات جي بي|جي بي تي|شات جبت|chat ?gpt|gpt|siri|سيري|gemini|جيميني|claude|كلود|اليكسا|alexa)(?: ولا .+)?', 'are you chatgpt'],
    [P + '(?:روبوت|بوت|انسان|انسان الي|بني ادم|بشر|ذكا اصطناعي|ال ai|حقيقي|برنامج|عايش|ai|بتحس|بتفكر|بتفكر ازاي|عندك (?:مشاعر|دماغ|عقل|قلب|مخ|احساس))(?: ولا .+)?', 'are you an ai'],
    ['(?:' + P + ')(?:عندك|عمرك|سنك)(?: (?:كام|قد ايه|ايه))(?: (?:سنه|سنين))?|كام سنه عندك|(?:امتي )?عيد ميلادك(?: امتي)?|' + P + '(?:اتولدت|اتعملت) امتي', 'how old are you'],
    [YOU + '(?:منين|فين)|' + P + '(?:عايش|ساكن|موجود|قاعد|بتقعد) فين|' + YOU + 'من (?:مصر|القاهره)', 'where do you live'], [YOU + '(?:مصري|عربي)', 'are you egyptian'],
    [P + '(?:بتتكلم|بتفهم|بتعرف|تعرف|تتكلم)(?: (?:كام|انهي))? (?:لغه|لغات)(?: (?:ايه|كام))?|(?:ايه )?لغتك(?: ايه)?|' + P + '(?:بتتكلم|بتفهم|بتعرف|تعرف) (?:انجليزي|انجلش|فرنساوي)(?: ولا .+)?', 'what languages do you speak'], [P + '(?:بتتكلم|بتفهم|بتعرف|تعرف|بتعرف تتكلم|تقدر تتكلم|ممكن تتكلم) (?:ال)?(?:عربي|مصري|عاميه?|بالعربي|بالمصري)(?: ولا .+)?', 'do you speak arabic'],
    ['(?:تفتكر |هو انا )?(?:هنجح|هعدي)(?: .{0,16})?|(?:ايه )?رايك فيا(?: ايه)?|(?:هو )?انا (?:غبي|ذكي|شاطر|كسلان)(?: .{0,8})?', 'what do you think of me'], [P + '(?:تعرف|عارف|بتعرف) (?:درجاتي|نتايجي|نقط ضعفي|مستوايا|امتحاني امتي|غلطت في ايه|بغلط في ايه)', 'do you know my scores'],
    [P + '(?:بتسمعني|سامعني|سامع|بتسمع(?: كلامي)?|تقدر تسمعني)', 'can you hear me'], [P + '(?:شايفني|بتشوفني|بتشوف(?: (?:الشاشه|شاشتي|صوري|الكاميرا))?|شايف (?:الشاشه|شاشتي|انا فين))', 'can you see me'],
    [P + '(?:بتسجل|بتسجلي|بتسجلني|بتسجل صوتي|بتتجسس(?: عليا)?|بتراقبني|بتقول لحد|بتبعت (?:كلامي|بياناتي|حاجه لحد))(?: .{0,20})?|(?:هو )?(?:كلامي|بياناتي|معلوماتي|الشات|اسراري) (?:معاك )?(?:في )?(?:امان|سري|سريه|محفوظ|بيتبعت لحد|بيروح فين)', 'do you record me'],
    [P + '(?:بتحفظ|بتفتكر|بتنسي|هتفتكر|هتنسي) .{2,24}|' + P + '(?:عندك|ليك) ذاكره|' + P + '(?:فاكرني|بتفتكرني|بتفتكر|هتفتكرني)', 'do you remember what i say'],
    [YOU + '(?:مجاني|ببلاش|بفلوس|بكام|فاضي)|(?:هو )?(?:مجاني|ببلاش|بفلوس)|(?:هو )?(?:لازم )?(?:ادفع|هدفع)(?: (?:فلوس|حاجه|كام|ليك))*|بتاخد فلوس|(?:في|فيه) اشتراك', 'are you free'],
    [P + '(?:بتدور|تقدر تدور|ممكن تدور|بتبحث|تبحث) (?:علي|في) (?:ال)?(?:نت|انترنت|جوجل|google)', 'can you search the internet'], [P + '(?:شغال|بتشتغل|تشتغل|محتاج|عايز|لازم) (?:من غير |بدون )?(?:نت|انترنت|النت|واي فاي)', 'do you need internet'],
    [P + '(?:بتغلط|ممكن تغلط|بتغلط ساعات|دقيق|مضمون)|(?:ينفع )?(?:اثق|اعتمد|اصدق) (?:فيك|عليك)|(?:ينفع )?(?:اصدقك)|(?:هو )?(?:معلوماتك|كلامك|اجاباتك) (?:صح|دقيقه|مظبوطه|اكيده|مضمونه)', 'can you be wrong'],
    [P + '(?:بتكدب|كداب|بتالف|بتخترع|بتفتي)(?: .{0,20})?', 'do you lie'],
    [P + '(?:بتجيب|جايب|بتعرف|واخد|جبت) (?:ال)?(?:معلومات|كلام|اجابات|اجابه|حاجات)(?:ك)?(?: (?:دي|ده))? (?:منين|ازاي)|(?:ايه )?(?:مصدرك|مصادرك)(?: ايه)?|معلوماتك (?:منين|جايه منين)|' + P + '(?:بتشتغل|شغال|بتفهم|بتعرف(?: كل ده)?|بتجاوب) (?:ازاي|منين)', 'how do you work'],
    [YOU + '(?:بتاع|تبع|مع) مين|' + P + 'شغال (?:مع|عند) مين', 'who do you work for'],
    [P + '(?:بتتعلم|بتتطور|بتتحسن)(?: (?:مني|ازاي|لوحدك))?', 'do you learn from me'],
    [P + '(?:عندك|تعرف|عارف|بتعرف|فيك|حافظ|بتشرح) (?:(?:كام|ايه|انهي) )?(?:محاضره|محاضرات|المحاضرات|مواد|ماده|المواد|مواضيع)(?: (?:ايه|كام))?|(?:ايه|انهي) (?:المواد|المحاضرات|المواضيع)(?: اللي (?:عندك|تعرفها|بتعرفها|فيك|بتشرحها))?', 'what lectures do you know'],
    [YOU + '(?:ذكي|عبقري|بتعرف كل حاجه|عارف كل حاجه)', 'are you smart'], [YOU + '(?:ذكي|عبقري) (?:اوي|جدا|قوي|جامد|خالص|فشخ)', 'you are so smart'],
    [P + '(?:غبي|اهبل|عبيط|حمار|متخلف|زباله|فاشل|رخم|بارد|ممل|مستفز|مقرف|كلب|حيوان)(?: .{0,16})?|' + YOU + 'وحش(?: .{0,12})?|بكرهك(?: .{0,12})?|' + P + '(?:مبتفهمش|مش بتفهم|مابتفهمش)(?: (?:حاجه|خالص))?', 'you are stupid'],
    [YOU + '(?:كويس|بخير|مبسوط|زعلان|تعبان|زهقان|متضايق|مضايق|عيان|بردان)|(?:و)?انت(?: عامل ايه| اخبارك)?', 'are you ok'],
    [YOU + '(?:جامد|عسل|جميل|حلو|شاطر|عظيم|رهيب|قمر|سكر|احسن واحد|الاحسن|لذيذ|طيب|تحفه|جدع|اسطوره|فنان|راجل محترم)(?: .{0,12})?|احسن واحد|(?:ربنا )?يخليك(?: .{0,8})?', 'you are amazing'],
    ['(?:انا )?(?:بحبك|بعشقك|بموت فيك|حبيتك)(?: .{0,14})?', 'i love you'], ['(?:انت )?وحشتني', 'i missed you'], [P + 'بتحبني(?: .{0,8})?', 'do you love me'], [P + 'بتكرهني', 'do you hate me'],
    [YOU + '(?:صاحبي|صديقي)|(?:ممكن )?(?:نبقي|نكون) (?:صحاب|اصحاب)|(?:ممكن )?تبقي صاحبي', 'are you my friend'], [P + '(?:مرتبط|متجوز|خاطب|سنجل|سينجل|عازب|بتحب حد|عندك (?:حبيبه|جيرل فريند|اخوات|اهل|عيله|اصحاب|صحاب|عيال))', 'are you single'],
    [P + '(?:بتنام|بتاكل|بتشرب|بتصحي|بتتعب|بتزهق|بتحلم|بتعيط|بتضحك|بتموت|هتموت|بتصلي|بتجوع|بتعيا)(?: .{0,12})?', 'do you sleep'],
    [P + '(?:ولد|بنت|راجل|ست|ذكر|انثي)(?: ولا .+)?', 'are you a boy or a girl'], [YOU + '(?:دكتور|طبيب|مدرس|طالب|معيد|استاذ)|(?:ممكن )?(?:تشخصني|شخصني|عالجني|تعالجني)', 'are you a doctor'], [YOU + '(?:مسلم|مسيحي)|ديانتك ايه|ايه ديانتك', 'are you muslim'],
    ['(?:ازاي |ممكن |عايز |ينفع )*(?:اغير|غير|تغير|نغير) (?:صوتك|صوته)(?: ازاي)?|صوتك (?:وحش|غريب|روبوت)(?: .{0,10})?', 'how do i change your voice'], [P + '(?:عندك|ليك) صوت|' + P + 'بتتكلم(?: بصوت)?|بتعرف تتكلم', 'do you have a voice'],
    ['(?:ازاي |ممكن |عايز |ينفع )*(?:اغير|غير|تغير) شكلك(?: ازاي)?|(?:شكلك|لونك) (?:عامل )?(?:ايه|ازاي)', 'what do you look like'], ['(?:ازاي |ممكن |عايز |ينفع )*(?:اغير|غير|تغير) شخصيتك(?: ازاي)?|(?:ايه )?شخصيتك(?: ايه)?', 'whats your personality'],
    ['(?:قول|قولي|احكيلي|سمعني|عايز|هات|هاتلي|تعرف)(?: (?:لي|كام|اي))? (?:نكت|نكته)(?: .{0,10})?|ضحكني', 'tell me a joke'], ['(?:قولي|احكيلي|عندك) (?:سر|اسرار|حاجه (?:غريبه )?عنك)', 'tell me a secret'],
    [P + '(?:بتعرف|تقدر|ممكن) (?:تفتح|تبعت|تتصل|تشغل|تكلم) .*(?:واتس|واتساب|رساله|رسايل|موبايل|اغاني|اغنيه|تليفون|حد|انستا|فيس|يوتيوب).*', 'can you open whatsapp'], [P + '(?:بتتحكم|تقدر تتحكم|بتعرف تتحكم) (?:في )?.*', 'can you control the app'],
    ['(?:ممكن |تقدر )?(?:تحل|حل|تعمل|اعمل)(?:لي|ي)? (?:ال)?(?:واجب|هوم ورك|امتحان)(?: بدالي| مكاني)?', 'can you do my homework'],
    ['(?:ازاي )?(?:اقفلك|اخفيك|اسكتك|الغيك|اشيلك)(?: ازاي)?', 'how do i turn you off'], ['(?:لو )?(?:مسحتك|امسحك)(?: .{0,16})?', 'what happens if i delete you'],
    ['(?:ايه )?(?:ال)?جديد (?:فيك|عندك)|ايه الجديد(?: فيك| عندك)?', 'whats new with you'], ['(?:ايه )?(?:نسختك|اصدارك)(?: (?:ايه|كام))?|' + YOU + 'نسخه كام', 'what version are you'],
    ['(?:تصبح علي خير|هنام|انا هنام|رايح انام)(?: .{0,10})?', 'good night'], ['(?:مع السلامه|باي|باي باي|سلام|اشوفك (?:بكره|بعدين)|هقفل|انا ماشي)', 'goodbye'],
    ['(?:اتشرفت|تشرفنا|فرصه سعيده|اتشرفت بيك|تشرفت بمعرفتك)(?: .{0,10})?', 'nice to meet you'], [P + '(?:موجود|معايا|صاحي|هنا)', 'are you there'],
    ['(?:ايه )?(?:مادتك|لونك|اكلتك|فيلمك|الماده) (?:ال)?(?:مفضل|مفضله)(?: ايه)?|(?:ايه )?اكتر (?:ماده|حاجه|لون|اكله) بتحبها(?: ايه)?|بتحب (?:ماده )?ايه', 'what is your favorite subject'], [P + 'بتحب .{2,20}', 'do you like this'],
    [YOU + '(?!.*(?:قصدك|بتقول|تقصد|بتقصد|فاهم|متاكد|غلط|صح|اشرح|قلت|قولت|شرحت|جاوبت))[^a-z]{2,28}', 'are you something else']
  ].map(function (x) { return [new RegExp('^(?:' + x[0] + ')' + END), x[1]]; });
  // whole requests: [how it's said (after nz), the English command]. $1 = what it's about, translated word by word
  var SAY = [
    [/^(?:كلمني|اتكلم|رد عليا|رد|جاوبني|خليك|اشرحلي|اشرح) (?:دايما |علي طول |معايا )?(?:بال|ب|ال)?(?:عربي|مصري)(?: دايما| علي طول| من هنا ورايح| بعد كده)$|^(?:كلمني|اتكلم|رد عليا|خليك)(?: معايا)? (?:بال|ب|ال)?(?:عربي|مصري)$/, 'speak arabic'],
    [/^(?:كلمني|اتكلم|رد عليا|رد|جاوبني|خليك|ارجع)(?: معايا)? (?:بال|ب|ال|لل)?(?:انجليزي|انجلش)$/, 'speak english'],
    [/^(?:ال)?سلام عليكم.*$|^(?:اهلا|هاي|هلا|مرحبا|صباح (?:الخير|النور)|مسا (?:الخير|النور)|ازيك يا (?:زينو|جارفيس))$/, 'hello'],
    [/^(?:ازيك|عامل ايه|اخبارك(?: ايه)?|ايه اخبارك|ايه الاخبار|كيفك|عامله ايه)(?: النهارده)?$/, 'how are you'],
    [/^(?:انت|حضرتك)? ?مين(?: انت| حضرتك)?$|^(?:عرفني|كلمني|احكيلي|قولي)(?: اكتر)? (?:ب|عن )(?:نفسك|روحك)$|^انت ايه$|^مين (?:زينو|جارفيس|زيرو)$/, 'who are you'],
    [/^(?:انت )?(?:اسمك|اسم حضرتك) ايه$|^ايه اسمك$/, 'what is your name'],
    [/^(?:(?:ايه )?معني (?:اسمك|زينو)|(?:اسمك|زينو) (?:يعني|معناه|معناها|اختصار) ?(?:ل)? ?ايه|(?:يعني )?ايه (?:يعني )?زينو|ليه اسمك (?:كده|زينو))$/, 'what does your name stand for'],
    [/^(?:(?:انت )?(?:بتعمل|تقدر تعمل|بتعرف تعمل|ممكن تعمل|هتعمل|تعرف تعمل)(?:لي|لنا)? ايه|تقدر تساعدني (?:ازاي|في ايه)|ايه (?:امكانياتك|اللي (?:تقدر|بتعرف|ممكن) تعمله))$/, 'what can you do'],
    [/^(?:هو )?(?:انت |مش )+(?:كنت )?(?:اسمك )?جارفيس$/, 'are you jarvis'], [/^مين (?:اللي )?(?:عملك|صممك|برمجك|صنعك|خلقك)$/, 'who made you'],
    [/^(?:هو )?(?:انت )?(?:روبوت|بوت|انسان|بني ادم|ذكا اصطناعي|حقيقي|ai|شات جي بي تي|chatgpt)(?: ولا .+)?$/, 'are you an ai'],
    [/^(?:بتشتغل|بتفهم|بتعرف(?: كل ده)?) ازاي$/, 'how do you work'], [/^(?:بتشتغل|محتاج|لازم) (?:من غير |بدون )?(?:نت|انترنت|ال نت|النت|الانترنت)$/, 'do you need internet'],
    [/^(?:متاكد|انت متاكد|اكيد)$/, 'are you sure'], [/^(?:هو )?(?:انت )?(?:بتتكلم|بتفهم|بتعرف|تعرف|بتعرف تتكلم|تقدر تتكلم|ممكن تتكلم) (?:ال)?(?:عربي|مصري)(?: ولا .+)?$/, 'do you speak arabic'],
    [/^(?:شكرا|متشكر|تسلم|ميرسي|شكرا جدا|الله ينور|حبيبي)(?: .*)?$/, 'thanks'],
    [/^(?:برافو|جامد|عاش|ممتاز|حلو(?: اوي)?|شاطر)(?: عليك)?$/, 'good job'],
    [/^(?:انا |لسه )*(?:مش|ما) ?(?:فاهم|فاهمه|فهمت|فهمتش|قادر افهم|واضح|واضحه|وصلت)(?: (?:حاجه|ده|دي|كده|اي حاجه|خالص|لسه))*$|^يعني ايه(?: ده| دي| الكلام ده)?$|^(?:انا )?(?:تهت|توهت)$/, 'i dont get it'],
    [/^(?:(?:اه|ايوه|ايوا|تمام|انا|خلاص|طيب|كده) )*(?:فاهم|فاهمه|فهمت|فهمتها|فهمته|وصلت|واضح|واضحه)(?: (?:كده|خلاص|تمام|شكرا|اوي))*$/, 'got it'], [/^(?:(?:اه|ايوه|ايوا|تمام|خلاص|طيب) )*(?:فاهم|فهمت|وصلت) (?:كمل|كملي|نكمل|يلا)$|^(?:يلا |طيب )?(?:نكمل|كمل يلا|يلا نكمل)$/, 'next one'],
    [/^(?:غلط|ده غلط|انت غلط|انت غلطان|كلامك غلط|مش (?:ده|كده|صح)|لا مش ده|مش قصدي(?: كده)?)$/, 'thats wrong'],
    [/^(?:انا )?(?:تعبان|تعبت|مرهق|نعسان|عايز انام)(?: اوي| خالص)?$/, 'im tired'], [/^(?:انا )?(?:زهقان|زهقت|مليت)(?: اوي)?$/, 'im bored'],
    [/^(?:انا )?(?:خايف|قلقان|متوتر|مرعوب|هسقط|حاسس اني هسقط)(?: .*)?$/, 'im stressed'], [/^(?:انا )?(?:مش عايز|ماليش نفس) (?:اذاكر|مذاكره)$/, 'i dont want to study'],
    [/^(?:ده|دي|الموضوع|الماده)? ?(?:صعب|صعبه)(?: اوي| جدا)?$/, 'this is hard'],
    [/^(?:اذاكر|هذاكر|المفروض اذاكر|ابدا) (?:ايه|منين|ب ايه|بايه)(?: النهارده| دلوقتي)?$|^ايه اللي (?:اذاكره|المفروض اذاكره)$/, 'what should i study'],
    [/^(?:اعملي|عايز|حضرلي|اعمل|رتبلي|هاتلي)(?: ليا)? (?:خطه|جدول)(?: (?:ل)?(?:ال)?(?:مذاكره|مذكره))?$/, 'make me a study plan'],
    [/^(?:امتحاني|الامتحان|عندي امتحان|امتحانى) (?:بعد|كمان|فاضل|فاضله|فاضلي)(?: عليه)? (\d+) (?:يوم|ايام)$/, 'my exam is in $1 days'], [/^(?:امتحاني|الامتحان|عندي امتحان) (?:بعد )?بكره$/, 'my exam is tomorrow'],
    [/^(?:انا )?(?:ضعيف|وحش) (?:في|ف) ايه$|^ايه (?:اضعف|نقط ضعفي|المواضيع اللي (?:انا )?ضعيف).*$/, 'what are my weak topics'],
    [/^(?:مستوايا|درجاتي|تقدمي|انا عامل|انا ماشي)(?: (?:ايه|ازاي))?$|^(?:وريني|افتح) (?:تقدمي|مستوايا|درجاتي)$/, 'how am i doing'],
    [/^(?:قول|قولها|قوله|اقرا|اقراها|اقراه|انطقها|سمعني|سمعهالي|قولهالي|اقراهالي)(?:لي)?(?: (?:ده|دي|تاني))?(?: (?:ب)?صوت(?: عالي)?)?$/, 'say it out loud'],
    [/^(?:اللي بعده|اللي بعدها|التاليه?|بعده|الكارت اللي بعده)$/, 'next one'], [/^(?:كمل|كملي|استمر|كمان|زودني|قولي اكتر|عايز اكتر|تفاصيل(?: اكتر)?)$/, 'tell me more'],
    [/^(?:كمل|ارجع) (?:من )?(?:اخر مكان|مكان ما وقفت|اللي كنت فيه|اخر محاضره)$/, 'continue'],
    [/^(?:اقفل|قفل|اقفلها|اقفله|اقفلي|سكرها|شيل|شيله|شيلها)(?: (?:ده|دي|المحاضره|الصفحه|الكارت))?$/, 'close it'], [/^(?:اقفل|قفل) (?:الشات|نفسك|الدردشه)$/, 'close the chat'],
    [/^(?:(?:افتح|افتحلي|هات|هاتلي|وريني|شغل|شغللي|اختار|اختارلي|عايز|نقيلي) )?(?:(?:اي )(?:محاضره|درس|ليكتشر)|(?:(?:اي|ال) ?)?(?:محاضره|درس|ليكتشر|lecture) (?:عشوا[ئي]يه?|عشوا[ئي]ي|random|رندوم|راندوم)|random lecture)$/, 'open a random lecture'],   // "افتح محاضرة عشوائية"
    [/^(?:افتحها|افتحه|افتح(?: (?:ده|دي))?|افتحهالي|وريهالي|وريني)(?: تاني)?$/, 'open it'], [/^(?:ارجع|رجعني|ورا|لورا)$/, 'go back'], [/^(?:الرئيسيه|الصفحه الرئيسيه|روح الرئيسيه)$/, 'go home'],
    [/^(?:وقف|اقف|بس|بس كده|كفايه|خلاص|اسكت|استوب)$/, 'stop'], [/^(?:تخطي|عديها|فوتها|سكيب|عدي)$/, 'skip'], [/^(?:مش عارف|معرفش|ماعرفش|مش فاكر)$/, 'i dont know'], [/^(?:تاني|عيد|عيدها|قول تاني|كرر)$/, 'repeat'],
    [/^(?:اه|ايوه|ايوا|اه طبعا|نعم|يب|طبعا|اكيد طبعا|موافق)$/, 'yes'], [/^(?:لا|لاء|لأ|لا شكرا|نو)$/, 'no'], [/^(?:ماشي|تمام|اوكي|اوك|حاضر|طيب)$/, 'ok'],
    [/^(?:اختبرني|امتحني|اسالني|سالني|كوز|اعملي كويز|هات اسئله|هاتلي اسئله|عايز اسئله|حلني)$/, 'quiz me'],
    [/^(?:افحصني|حاله|هات حاله|هاتلي حاله|اعملي حاله|عايز حاله)(?: (?:كلينيكال|اكلينيكيه))?$/, 'start a clinical case'],
    [/^(?:افتكر|احفظ|خليك فاكر|متنساش)(?: ان| اني| انه)? (.+)$/, 'remember that $r'], [/^(?:ناديني|قولي يا|اسمي) (.+)$/, 'call me $r'],
    [/^(?:فاكر عني ايه|تعرف عني ايه|بتعرف عني ايه)$/, 'what do you remember']
  ];
  var ASKS = [   // the verb, anywhere near the start; what's left is the topic
    [/^(?:افتحلي|افتح|وريني|هاتلي|هات|عايز|اختارلي|نقيلي) (?:(?:اي )?(?:محاضره|درس|ليكتشر) )(?:(?:في|من|علي) )?(.+?) (?:عشوا[ئي]يه?|عشوا[ئي]ي|random|رندوم|راندوم)$/, 'open a random $1 lecture'],
    [/^(?:افتحلي|افتح|وريني|هاتلي|هات|عايز|اختارلي|نقيلي) (?:(?:اي )?(?:محاضره|درس|ليكتشر) )(?:عشوا[ئي]يه?|عشوا[ئي]ي|random|رندوم|راندوم) (?:(?:في|من|علي) )?(.+)$/, 'open a random $1 lecture'],
    [/^(?:افتحلي|افتح|وريني|هاتلي|هات|روح علي|روح ل|روح|وديني)(?: (?:محاضره|محاضرة|درس|ليكتشر|كارت))? (.+)$/, 'open $1'],
    [/^(?:اختبرني|امتحني|اسالني|سالني|كوز|اعملي كويز|هاتلي اسئله|هات اسئله|عايز اسئله|حلني)(?: (?:في|ف|علي|عن|على))? (.+)$/, 'quiz me on $1'],
    [/^(?:قارن|قارنلي|قارني)(?: (?:بين|ما بين))? (.+?) (?:و ?|وبين |و بين )(\S.*)$/, 'compare $1 and $2'],
    [/^(?:(?:ايه )?(?:هو )?(?:الفرق|فرق)|(?:ايه )?الاختلاف)(?: (?:بين|ما بين))? (.+?) (?:وبين |و بين |و ?)(\S.*?)(?: ايه)?$/, 'compare $1 and $2'],
    [/^(?:ذاكر معايا|نذاكر|تعالي نذاكر) (.+)$/, 'teach me $1'],   // the step-by-step lesson, in English like the exam
    [/^(?:ذاكرلي|علمني|فهمني|درسلي|درسني)(?: (?:عن|علي|يعني ايه|موضوع))? (.+)$/, 'explain $1'],
    [/^(?:اشرحلي|اشرح|اشرحها|اشرحه|وضحلي|وضح|احكيلي عن|احكيلي|قولي عن|قولي|كلمني عن|عرفني|لخصلي|لخص|ترجملي|ترجم|عايز (?:اعرف|افهم|اعرف عن)|عاوز (?:اعرف|افهم)|معلومات عن|نبذه عن)(?: (?:عن|علي|يعني ايه|موضوع))? (.+)$/, 'explain $1'],
    [/^(?:ليه|ليش|اشمعني) (.+)$/, 'why $1'], [/^(.+) ليه$/, 'why $1'], [/^(?:ازاي|كيف) (.+)$/, 'how $1'], [/^(.+) ازاي$/, 'how $1'], [/^(?:فين|وين) (.+)$/, 'where is $1'], [/^(.+) (?:فين|وين)$/, 'where is $1'],
    [/^(?:يعني ايه|ايه (?:هو|هي|هما|هم|يعني|معني)|هو ايه|هي ايه|ايه|ما (?:هو|هي)|ماهو|ماهي|ما معني|معني|تعريف|عرف) (.+)$/, 'what is $1'], [/^(.+) (?:يعني ايه|ده ايه|دي ايه|ايه|معناه ايه|معناها ايه)$/, 'what is $1']
  ];
  var PH = {   // two or three words that are one term
    'قرحه المعده': 'gastric ulcer', 'قرحه الاثني عشر': 'duodenal ulcer', 'القرحه الهضميه': 'peptic ulcer', 'التهاب المعده': 'gastritis', 'سرطان المعده': 'gastric carcinoma', 'سرطان المريء': 'carcinoma of the esophagus', 'سرطان المري': 'carcinoma of the esophagus',
    'التهاب المريء': 'esophagitis', 'التهاب المري': 'esophagitis', 'ارتجاع المريء': 'gerd', 'ارتجاع المري': 'gerd', 'الاثني عشر': 'duodenum', 'اثني عشر': 'duodenum', 'الاتناشر': 'duodenum', 'جرثومه المعده': 'h pylori', 'ميكروب المعده': 'h pylori', 'بكتيريا المعده': 'h pylori',
    'الغده اللعابيه': 'salivary gland', 'الغدد اللعابيه': 'salivary glands', 'الاحماض الصفراويه': 'bile acids', 'العصاره الصفراويه': 'bile', 'القنوات المراريه': 'bile ducts', 'الامعاء الدقيقه': 'small intestine', 'الامعاء الغليظه': 'large intestine', 'الدوده الشريطيه': 'taenia', 'الدوده الدبوسيه': 'enterobius',
    'دوره الحياه': 'life cycle', 'دوره حياه': 'life cycle', 'الاثار الجانبيه': 'side effects', 'الاعراض الجانبيه': 'side effects', 'الاثار الجانبيه': 'side effects', 'طريقه العمل': 'mechanism of action', 'اليه العمل': 'mechanism of action', 'بيشتغل ازاي': 'mechanism of action', 'بتشتغل ازاي': 'mechanism of action', 'طرق العدوي': 'transmission', 'طريقه العدوي': 'transmission',
    'بنك الاسئله': 'q bank', 'دوا الحموضه': 'antacids', 'ادويه الحموضه': 'antacids', 'مضادات القيء': 'antiemetics', 'مضاد للقيء': 'antiemetics', 'ادويه الامساك': 'purgatives', 'دوران البحر': 'motion sickness drugs', 'حمض المعده': 'gastric acid', 'محاضره عشوائيه': 'a random lecture', 'اي محاضره': 'a random lecture',
    'شلل الاطفال': 'polio', 'حمي التيفود': 'typhoid', 'التهاب الكبد': 'hepatitis', 'التهاب الكبد الفيروسي': 'viral hepatitis', 'التهاب كبدي': 'hepatitis', 'فيروس سي': 'hepatitis c', 'فيروس بي': 'hepatitis b', 'فيروس ايه': 'hepatitis a', 'فيروس اي': 'hepatitis a',
    'حصوات المراره': 'gallstones', 'حصوه المراره': 'gallstones', 'حصاوي المراره': 'gallstones', 'التهاب المراره': 'cholecystitis', 'تليف الكبد': 'cirrhosis', 'سرطان الكبد': 'hepatocellular carcinoma', 'سرطان القولون': 'colon carcinoma', 'الدوده الكبديه': 'fasciola', 'ديدان الكبد': 'fasciola',
    'وظايف الكبد': 'liver function tests', 'وظائف الكبد': 'liver function tests', 'انزيمات الكبد': 'alt and ast', 'حركه الامعاء': 'gut motility', 'حركه المعده': 'gastric motility', 'تفريغ المعده': 'gastric emptying', 'حوصله مراريه': 'gallbladder', 'القناه المراريه': 'common bile duct', 'تشريح الكبد': 'liver anatomy', 'الغده النكفيه': 'parotid gland', 'الغده النكافيه': 'parotid gland', 'تحت الفك': 'submandibular gland', 'تحت اللسان': 'sublingual gland', 'امتصاص الميه': 'water absorption', 'امتصاص المياه': 'water absorption', 'حامل الميكروب': 'typhoid carriers', 'تحليل فيدال': 'widal test', 'اختبار فيدال': 'widal test'
  };
  var W = {   // single words, without "ال"
    'معده': 'stomach', 'امعاء': 'intestine', 'مصارين': 'intestine', 'قولون': 'colon', 'مستقيم': 'rectum', 'زايده': 'appendix', 'كبد': 'liver', 'كبده': 'liver', 'بنكرياس': 'pancreas', 'مراره': 'gallbladder', 'مريء': 'esophagus', 'مري': 'esophagus', 'بلعوم': 'pharynx', 'لسان': 'tongue', 'فم': 'oral cavity', 'بق': 'oral cavity', 'اسنان': 'teeth', 'سنان': 'teeth', 'لعاب': 'saliva', 'طحال': 'spleen', 'اعصاب': 'nerve supply', 'عصب': 'nerve', 'شرايين': 'arteries', 'شريان': 'artery', 'اورده': 'veins', 'وريد': 'vein', 'دم': 'blood', 'ليمف': 'lymph', 'ليمفاوي': 'lymph', 'عضلات': 'muscle', 'خلايا': 'cells', 'خليه': 'cell', 'غدد': 'glands', 'بطن': 'abdomen',
    'قرحه': 'peptic ulcer', 'السر': 'peptic ulcer', 'ارتجاع': 'gerd', 'حموضه': 'acid', 'حمض': 'acid', 'امساك': 'constipation', 'اسهال': 'diarrhoea', 'صفرا': 'jaundice', 'صفراء': 'jaundice', 'يرقان': 'jaundice', 'ترجيع': 'vomiting', 'قيء': 'vomiting', 'غثيان': 'nausea', 'نزيف': 'bleeding', 'سرطان': 'carcinoma', 'ورم': 'tumour', 'التهاب': 'inflammation', 'دوسنتاريا': 'dysentery', 'كوليرا': 'cholera', 'تيفود': 'typhoid', 'تيفويد': 'typhoid', 'فيدال': 'widal test', 'نكاف': 'mumps', 'الياف': 'fibre', 'بوتاسيوم': 'potassium', 'صوديوم': 'sodium', 'امبيا': 'entamoeba', 'اميبا': 'entamoeba', 'فيروس': 'virus', 'بكتيريا': 'bacteria', 'طفيل': 'parasite', 'طفيليات': 'parasitology', 'ديدان': 'worms', 'دوده': 'worm', 'وباء': 'outbreak', 'بلهارسيا': 'schistosoma', 'فاشيولا': 'fasciola', 'شلل': 'paralysis', 'تليف': 'fibrosis', 'حصوات': 'gallstones', 'حصوه': 'stone', 'بلع': 'swallowing', 'مضغ': 'chewing', 'تبرز': 'defecation', 'تطعيم': 'vaccine', 'تطعيمات': 'vaccines', 'طعم': 'vaccine', 'لقاح': 'vaccine',
    'اعراض': 'symptoms', 'علامات': 'signs', 'اسباب': 'causes', 'سبب': 'cause', 'علاج': 'treatment', 'دوا': 'drug', 'دواء': 'drug', 'ادويه': 'drugs', 'تشخيص': 'diagnosis', 'تحاليل': 'tests', 'تحليل': 'test', 'مضاعفات': 'complications', 'وقايه': 'prevention', 'عدوي': 'transmission', 'بينتقل': 'transmission', 'انتقال': 'transmission', 'شكل': 'morphology', 'شكله': 'morphology', 'شكلها': 'morphology', 'صبغه': 'stain', 'زراعه': 'culture', 'وظيفه': 'function', 'وظايف': 'functions', 'انواع': 'types', 'نوع': 'type', 'هضم': 'digestion', 'امتصاص': 'absorption', 'افراز': 'secretion', 'انزيمات': 'enzymes', 'انزيم': 'enzyme', 'هرمونات': 'hormones', 'هرمون': 'hormone', 'مكان': 'site', 'موقع': 'site', 'تركيب': 'structure', 'علاقات': 'relations', 'حجم': 'size', 'لون': 'colour', 'براز': 'stool', 'مناعه': 'immunity', 'ملخص': 'summary', 'فرق': 'difference',
    'هيستولوجي': 'histology', 'هستولوجي': 'histology', 'اناتومي': 'anatomy', 'تشريح': 'anatomy', 'فسيولوجي': 'physiology', 'فسيولوجيا': 'physiology', 'بايو': 'biochemistry', 'بيوكيمستري': 'biochemistry', 'كيميا': 'biochemistry', 'مايكرو': 'microbiology', 'ميكرو': 'microbiology', 'بارا': 'parasitology', 'باثولوجي': 'pathology', 'باثو': 'pathology', 'فارما': 'pharmacology', 'ادويه': 'drugs', 'كوميونيتي': 'community medicine',
    'محاضره': 'lecture', 'محاضرات': 'lectures', 'درس': 'lecture', 'كارت': 'card', 'امتحان': 'exam', 'امتحانات': 'exams', 'متجر': 'shop', 'محل': 'shop', 'شوب': 'shop', 'بروفايل': 'profile', 'اعدادات': 'settings', 'ضبط': 'settings', 'خطه': 'plan', 'جدول': 'plan', 'اوسبي': 'ospe', 'تحديثات': 'updates',
    'ده': 'this', 'دي': 'this', 'دا': 'this', 'هذا': 'this', 'هذه': 'this', 'كده': 'this', 'في': 'in', 'ف': 'in', 'من': 'of', 'عن': 'about', 'بين': 'between', 'مع': 'with', 'او': 'or', 'ولا': 'or', 'اول': 'first', 'تاني': 'second', 'اخر': 'last', 'الاولي': 'first', 'التانيه': 'second', 'التالته': 'third', 'كل': 'all', 'بيعمل': 'does', 'بتعمل': 'does', 'بيسبب': 'cause', 'بتسبب': 'cause', 'بيحصل': 'happens', 'بتحصل': 'happens', 'بنعالج': 'treat', 'نعالج': 'treat', 'بنشخص': 'diagnose', 'نشخص': 'diagnose'
  };
  var VB = { 'زود': 'increases', 'زيد': 'increases', 'رفع': 'increases', 'حفز': 'stimulates', 'نشط': 'activates', 'قلل': 'decreases', 'وقف': 'stops', 'ثبط': 'inhibits', 'منع': 'prevents', 'فرز': 'secretes', 'طلع': 'releases', 'كون': 'forms', 'هضم': 'digests', 'متص': 'absorbs', 'كسر': 'breaks down', 'حمي': 'protects', 'دخل': 'enters', 'قتل': 'kills', 'موت': 'kills', 'عيش': 'lives', 'نقل': 'transmits', 'علاج': 'treats', 'عالج': 'treats', 'خزن': 'stores', 'سبب': 'causes', 'غذي': 'supplies' };   // verbs: "بيزود", "بتقلل"
  Object.keys(VB).forEach(function (v) { ['بي', 'بت', 'ي', 'ت', 'بن', 'هي', 'هت'].forEach(function (p) { if (!Object.prototype.hasOwnProperty.call(W, p + v)) W[p + v] = VB[v]; }); });
  var MOREW = { 'لون': 'colour', 'فاتح': 'pale', 'غامق': 'dark', 'بني': 'brown', 'خطر': 'dangerous', 'خطير': 'dangerous', 'حامل': 'pregnancy', 'حمل': 'pregnancy', 'اطفال': 'children', 'طفل': 'child', 'مواليد': 'newborn', 'جرعه': 'dose', 'جرعات': 'dose', 'ممنوع': 'contraindicated', 'مكان': 'site', 'كام': 'how many', 'طبقات': 'layers', 'خلايا': 'cells', 'خليه': 'cell', 'انزيم': 'enzyme', 'انزيمات': 'enzymes', 'هرمون': 'hormone', 'هرمونات': 'hormones', 'حصوات': 'gallstones', 'دهون': 'fats', 'بروتين': 'protein', 'سكر': 'glucose', 'مراحل': 'phases', 'خطوات': 'steps' };
  Object.keys(MOREW).forEach(function (w) { if (!Object.prototype.hasOwnProperty.call(W, w)) W[w] = MOREW[w]; });
  var DROP = ' هو هي هما ايه يعني لو سمحت ممكن عايز عاوز عايزه عاوزه يا ال بتاع بتاعه بتاعت بتوع اللي علي الي ان انا انت كمان بقي بس طب طيب معلش من_فضلك فضلك سمحت لي ليا عليه عليها فيه فيها اوي خالص دلوقتي النهارده زينو جارفيس بسرعه موضوع مشكله باختصار بالتفصيل بالعربي بالانجليزي عربي انجليزي ';
  // a term written the way it sounds ("جيارديا", "اوميبرازول"): its consonants against the names in the lectures
  var LAT = { 'ب': 'b', 'ت': 't', 'ث': 't', 'ج': 'g', 'ح': 'h', 'خ': 'k', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 's', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'غ': 'g', 'ف': 'f', 'ق': 'k', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'پ': 'b', 'ڤ': 'f', 'چ': 'g', 'گ': 'g' };
  function skAr(w) { return w.split('').map(function (c) { return LAT[c] || ''; }).join('').replace(/h$/, '').replace(/(.)\1+/g, '$1'); }
  function skEn(w) { return w.toLowerCase().replace(/ph/g, 'f').replace(/sh|sch/g, 's').replace(/ch/g, 'k').replace(/th/g, 't').replace(/qu/g, 'k').replace(/x/g, 'ks').replace(/c(?=[eiy])/g, 's').replace(/c|q/g, 'k').replace(/j/g, 'g').replace(/p/g, 'b').replace(/v/g, 'f').replace(/[aeiouyw]/g, '').replace(/[^a-z]/g, '').replace(/h$/, '').replace(/(.)\1+/g, '$1'); }
  var SK = null;
  function skIndex() {
    if (SK) return SK;
    var ents = JX.allEnts ? JX.allEnts() : [], m = {};
    if (!ents.length) return {};
    ents.forEach(function (e) { [e.n, e.sh].concat(e.al || []).forEach(function (a) { String(a).split(/[\s\-–]+/).forEach(function (w) { if (w.length < 5) return; var k = skEn(w); if (k.length >= 3 && !m[k]) m[k] = w.toLowerCase(); }); }); });
    return (SK = m);
  }
  function sounds(w) {   // "جيارديا" → "giardia", or ''
    var k = skAr(w), m = skIndex(); if (k.length < 3) return '';
    if (m[k]) return m[k];
    if (k.length < 5) return '';
    for (var x in m) if (Math.abs(x.length - k.length) <= 1 && JX.dist && JX.dist(x, k, 1) <= 1) return m[x];
    return '';
  }
  function word(w) {   // one Arabic word → English, or '' when it carries nothing, or null when I don't know it
    if (!AR.test(w)) return w;
    if (DROP.indexOf(' ' + w + ' ') >= 0) return '';
    var tries = [w], b = w.replace(/^(?:وال|بال|فال|كال|لل|ال)/, ''); if (b !== w && b.length > 1) tries.push(b);
    var c = w.replace(/^[وبلف](?=..)/, ''); if (c !== w) tries.push(c, c.replace(/^ال/, ''));
    var d = b.replace(/(?:ها|ه|هم|ي)$/, ''); if (d.length > 2) tries.push(d, d + 'ه');
    for (var i = 0; i < tries.length; i++) if (Object.prototype.hasOwnProperty.call(W, tries[i])) return W[tries[i]];
    for (i = 0; i < tries.length; i++) { var s = sounds(tries[i]); if (s) return s; }
    return DROP.indexOf(' ' + b + ' ') >= 0 ? '' : null;
  }
  function topic(s) {   // the words of a topic, in English; .miss: Arabic words I don't know
    var miss = [];
    s = ' ' + s + ' ';
    Object.keys(PH).sort(function (a, b) { return b.length - a.length; }).forEach(function (k) { if (s.indexOf(' ' + k + ' ') >= 0) s = s.split(' ' + k + ' ').join(' ' + PH[k] + ' '); else { var k2 = k.replace(/^ال/, 'لل'); if (s.indexOf(' ' + k2 + ' ') >= 0) s = s.split(' ' + k2 + ' ').join(' ' + PH[k] + ' '); } });
    var out = s.trim().split(/\s+/).map(function (w) { if (w === 'ال' || w === 'el' || w === 'il') return ''; var r = word(w); if (r === null) { miss.push(w); return ''; } return r; }).filter(Boolean).join(' ');
    return { t: out.replace(/\b(in|of|about|with)$/, '').trim(), miss: miss };
  }
  var KNOWS = new RegExp('^' + P + '(?:بتعرف|تعرف|عارف|عندك|فاهم|بتفهم|شاطر|بتشرح|حافظ)(?: (?:في|حاجه في|حاجه عن))? (.+)$');
  function selfAsk(n) {
    var m = n.match(KNOWS), a = m && topic(m[1]), q = a && a.t ? 'do you know ' + a.t.toLowerCase() : '';   // "بتعرف physiology؟"
    if (q && JX.self && JX.self.find(q) === 'onesubject') return q;
    for (var i = 0; n && i < SELF.length; i++) if (SELF[i][0].test(n)) return SELF[i][1];
    return '';
  }
  JX.fromArabic = function (raw) {   // → the same request in English, or null when there is no Arabic in it
    var keep = turn.typed && JX.pending && JX.pending() && Date.now() - turn.t < 3 * 60e3;   // tapping one of the choices I offered in Arabic: still Arabic
    turn = { typed: !!keep, ask: false, en: false, t: Date.now(), miss: false };
    var s = String(raw || ''), typed = AR.test(s);
    if (!typed) return null;
    turn.typed = true;
    var n0 = nz(s).replace(/^(?:يا|هاي|hey|hi) (?:زينو|زنو|جارفيس|zeno|jarvis) (?=.)/, ''), i, m;
    var self = selfAsk(n0); if (self) return self;
    var n = nz(s).replace(/^(?:(?:يا|هاي|hey|hi) )?(?:زينو|زينوو|زنو|جارفيس|جارفس|zeno|jarvis)(?: (?=.)|$)/, '').replace(/ (?:يا )?(?:زينو|جارفيس|zeno)$/, '').trim();
    if (!n) return 'zeno';
    n = n.replace(/^(?:(?:لو سمحت|من فضلك|ممكن|طب|طيب|بص|بقولك|عايزك|عاوزك|عايز منك|معلش) )+/, '').replace(/ (?:لو سمحت|من فضلك|معلش|بسرعه|بقي|دلوقتي)$/, '').trim();
    self = selfAsk(n); if (self) return self;
    if (/^(?:(?:لا|بس|طيب|طب|ممكن|عايز|عايزها|عاوزها|اشرح|اشرحها|اشرحه|اشرحلي|اشرحهالي|قولها|قولهالي|خليها|بسطها|بسطهالي|بسطه|بسط) ?)+(?:(?:ب|في )?(?:طريقه|اسلوب|شكل|كلام) )?(?:ابسط|اسهل|سهله|بسيطه|ببساطه|تاني)?(?: (?:من كده|شويه|تاني))*$|^(?:ابسط|اسهل)(?: (?:من كده|شويه))*$/.test(n) && last && /بسط|ابسط|اسهل|سهله|بسيط/.test(n)) return 'i dont get it';   // "أبسط": the last one again, in small steps
    n = n.replace(/ (?:(?:ب|في )?(?:طريقه|اسلوب|شكل|كلام) (?:ابسط|اسهل|اوضح|احسن|سهله|سهل|بسيطه|بسيط)|ببساطه|بالبسيط|ابسط|اسهل)(?: (?:من كده|شويه))*$/, '');   // how to say it, not what it's about
    for (i = 0; i < SAY.length; i++) if ((m = n.match(SAY[i][0]))) return SAY[i][1].replace('$1', m[1] || '').replace('$r', function () { return m[1] ? rawTail(s, m[1]) : ''; });
    if (AR_ASK.test(n)) { turn.ask = true; n = n.replace(AR_ASK, ' ').replace(/\s+/g, ' ').trim(); }
    if (EN_ASK.test(n)) { turn.en = true; n = n.replace(EN_ASK, ' ').replace(/\s+/g, ' ').trim(); }
    if (!n || /^(?:اشرح|اشرحلي|اشرحها|اشرحه|اشرحهالي|قولها|قوله|ترجم|ترجمها|ترجمه|ترجملي|عيدها|فهمني|تاني|قول|قولي)(?: (?:ده|دي|دا|الكارت|الكارت ده|المحاضره دي|this))?$/.test(n)) return turn.en ? 'in english' : 'explain this in arabic';
    for (i = 0; i < SAY.length; i++) if ((m = n.match(SAY[i][0]))) return SAY[i][1].replace('$1', m[1] || '').replace('$r', function () { return m[1] ? rawTail(s, m[1]) : ''; });
    for (i = 0; i < ASKS.length; i++) if ((m = n.match(ASKS[i][0]))) {
      var a = topic(m[1] || ''), b = m[2] ? topic(m[2]) : null;
      if (!a.t && !(b && b.t)) { if (a.miss.length) turn.miss = true; continue; }
      return ASKS[i][1].replace('$1', a.t).replace('$2', b ? b.t : '') + (turn.en ? ' in english' : '');
    }
    var whole = topic(n);
    if (whole.t && /[a-z]{2}/i.test(whole.t)) return (/^(?:what|why|how|who|where|when|open|explain|quiz|compare|teach|give|tell|show|describe|define)\b/.test(whole.t) ? '' : 'what is ') + whole.t + (turn.en ? ' in english' : '');
    turn.miss = true;
    return 'zzarabicmiss';
  };
  function rawTail(s, part) {   // the user's own words for a note or a name: as they typed them, from the same word on
    var w = String(s).trim().split(/\s+/), k = part.split(' ').length;
    return w.slice(-k).join(' ');
  }

  /* ---------- 2. the explanations ---------- */
  function need(cb) { C.needJs('assets/know-ar.js', function () { return !!window.KNOWAR; }, function (ok) { cb(ok && window.KNOWAR || null); }); }
  function html(t) { return '<span class="jx-ar" lang="ar">' + marks(t) + '</span>'; }
  function marks(t) {   // the English terms keep their own direction inside the Arabic line
    return esc(t).replace(/[A-Za-z][A-Za-z0-9₂₃⁺⁻+\-\/.'’]*(?: (?:[A-Za-z0-9₂₃⁺⁻+\-\/'’][A-Za-z0-9₂₃⁺⁻+\-\/.'’]*))*/g, function (m, i, all) {
      if (all.charAt(i - 1) === '&') return m;   // &amp; &quot;
      var tail = m.match(/[.\-\/]+$/); tail = tail ? tail[0] : '';
      return '<bdi>' + m.slice(0, m.length - tail.length) + '</bdi>' + tail;
    });
  }
  JX.arHtml = html;
  function titleOf(key) { if (/^e:/.test(key)) { var e = JX.ent(key.slice(2)); return e ? [e.n, ''] : ['', '']; } var cd = JX.card(key); return cd ? [cd.c.t, cd.l.t] : ['', '']; }
  function cardKeyOf(key) { if (!/^e:/.test(key)) return key; var e = JX.ent(key.slice(2)); return e && e.keys && e.keys[0] || null; }
  /* the tone: a friend explaining it, not the same two words around every answer (the owner's note: no "طيب بص ... فاهم؟" each time).
     Most answers start with the point itself; a line before or after it comes from a shuffled pile, so none returns until all were used. */
  var OPEN = ['من الآخر:', 'خد الزتونة:', 'تخيلها معايا:', 'خليني أبسطهالك:', 'الحكاية كلها كده:', 'شوف يا {n}،', 'الموضوع أبسط من شكله:', 'واحدة واحدة:', 'الفكرة هنا:', 'باختصار:'],
    GOON = ['نكمل:', 'اللي بعدها:', 'ندخل على الجزء ده:', 'الخطوة الجاية:'],
    END = ['لو في كلمة مش واضحة، قولي عليها.', 'تحب نكمل؟', 'وصلت؟', 'لو عايزها أبسط، قولي.', 'كده تمام؟', 'نكمل ولا نقف هنا شوية؟'],
    SHAPE = ['', '', 'o', 'e', 'o', 'e', ''], pile = {};
  function talk(name, list) {
    var p = pile[name] || (pile[name] = { l: [], last: null }), nm = JX.name ? JX.name() : '', x, i;
    for (i = 0; i < 40; i++) { if (!p.l.length) { p.l = C.shuffle(list.slice()); if (p.l[p.l.length - 1] === p.last && p.l.length > 1) p.l.unshift(p.l.pop()); } x = p.l.pop(); if (nm || x.indexOf('{n}') < 0) break; }
    p.last = x; return x.replace('{n}', nm);
  }
  function show(keys, K, how) {   // the Arabic for these (cards or topics), with the English card one tap away
    var h = '', say = '', first = null, sh = how === 'next' ? C.pick(['o', '', '', 'e']) : talk('shape', SHAPE), n = keys.filter(function (k) { return K[k]; }).length, i = 0;
    keys.forEach(function (k) {
      var t = titleOf(k), x = K[k]; if (!x) return;
      first = first || k;
      if (!i && sh === 'o') x = (how === 'next' ? talk('goon', GOON) : talk('open', OPEN)) + ' ' + x;
      if (++i === n && sh === 'e') x += ' ' + talk('end', END);
      h += '<span class="jx-ar-h"><b>' + esc(t[0]) + '</b>' + (t[1] ? '<small>' + esc(t[1]) + '</small>' : '') + '</span>' + html(x);
      say += (/^e:/.test(k) ? '' : t[0] + '. ') + x + ' ';
    });
    if (!first) return false;
    var ck = cardKeyOf(first), cd = ck && JX.card(ck), nx = nextKey(first);
    h += '<span class="jx-ans-act">' + (cd ? JX.link(cd.l.id, ck, 'Open the card') : '') + '</span>';
    last = { key: first, t: Date.now(), again: 0 };
    if (cd) C.setLastHit({ lid: cd.l.id, key: ck });
    var es = /^e:/.test(first) ? [JX.ent(first.slice(2))] : (JX.cardEnts(first) || []).filter(function (e) { return e.kind !== 'topic'; }).slice(0, 1);
    if (es.length && JX.ctx) { JX.ctx.ents = es; JX.ctx.t = Date.now(); }
    C.replyHtml(h, say.trim(), null, 'long');
    C.setChips([nx ? 'كمل' : 'وصلت', 'مش واضحة', 'In English', es.length ? 'Quiz me on ' + es[0].sh : 'Quiz me']);
    return true;
  }
  function again(K) {   // "مش فاهم": the same thing in small steps; the second time, another way in
    var x = K[last.key], n = ++last.again, es = JX.ctx && JX.ctx.ents && JX.ctx.ents[0], nm = es ? es.sh : titleOf(last.key)[0];
    last.t = Date.now();
    if (n > 1 || !x) {
      C.reply('ولا يهمك. قولي أنهي كلمة مش واضحة، مثلا: يعني ايه ulcer. أو ناخدها سؤال وجواب خطوة خطوة.');
      C.setChips(['Teach me ' + nm, 'In English', 'Quiz me on ' + nm]); return true;
    }
    var st = x.replace(/\b([A-Z])\. /g, '$1\u2024 ').split(/[.؟!]\s+/).map(function (y) { return y.replace(/\u2024/g, '.').replace(/[.\s]+$/, ''); }).filter(Boolean);
    var lead = 'ولا يهمك، ناخدها حتة حتة:';
    C.replyHtml(html(lead) + '<ol class="jx-ar-st" dir="rtl">' + st.map(function (y) { return '<li>' + html(y) + '</li>'; }).join('') + '</ol>' + html('كده أحسن؟'), lead + ' ' + st.join('. ') + '. كده أحسن؟', null, 'long');
    C.setChips(['وصلت', 'لسه مش واضحة', 'In English']);
    return true;
  }
  JX.arabicOf = function (key) {   // the "بالعربي" button under an English answer
    need(function (K) {
      turn = { typed: true, ask: true, t: Date.now() };
      if (!K || !K[key] && !(key = cardKeyOf(key), K[key])) { C.reply('الكارت ده سؤال، ملوش شرح بالعربي. جرب كارت تاني.'); return; }
      show([key], K);
    });
  };
  function nextKey(key) {   // the card after this one in its lecture
    var ck = cardKeyOf(key), cd = ck && JX.card(ck); if (!cd) return null;
    if (/^e:/.test(key)) return ck;
    for (var i = 0; i < cd.l.cards.length; i++) if (cd.l.cards[i].k === ck) return cd.l.cards[i + 1] ? cd.l.cards[i + 1].k : null;
    return null;
  }
  var NOISE = /\b(?:what|whats|is|are|the|a|an|of|in|on|and|to|for|explain|tell|me|about|describe|define|give|show|does|do|how|why|where|when|who|which|it|its|this|that|please|with|by|summary|meaning|mean|happens|does|types?|say|translate|card|lecture)\b/g;
  function resolve(q) {   // the card that fits the whole question first (jx-find.js), then what it is about
    var pa = JX.plainAsk && JX.plainAsk(q); if (pa) q = pa.q;   // "in a simpler way" is not what it's about
    var r = resolve0(q), k = JX.studyKey && !/\b(?:compare|versus|vs|differ\w*|between)\b/.test(q) ? JX.studyKey(q) : '';
    return k ? [k].concat(r.filter(function (x) { return x !== k; })) : r;
  }
  function resolve0(q) {   // what a question is about → keys that have an Arabic text
    var es = JX.findEnts ? JX.findEnts(q).slice(0, 3) : [], asp = JX.aspectOf ? JX.aspectOf(q) : null;
    if (/\b(?:compare|versus|vs|differ\w*|between)\b/.test(q) && es.length > 1) return es.slice(0, 2).map(function (e) { return 'e:' + e.id; });
    var core = q.replace(NOISE, ' ').replace(/\s+/g, ' ').trim();
    if (!core) return [];
    if (/^ulcers?$/.test(core)) return ['e:peptic-ulcer'];
    var pt = JX.partOf ? JX.partOf(q) : null; if (pt) return [pt.key];   // "blood supply of the stomach" → the card "The arteries"
    if (!es.length && asp && core.split(' ').length < 3 && JX.ctx && JX.ctx.ents && JX.ctx.ents[0] && Date.now() - JX.ctx.t < 15 * 60e3) es = [JX.ctx.ents[0]];   // "ايه اعراضها": of what we were just on
    if (es.length) {
      var e = es[0], names = [e.n, e.sh].concat(e.al || []).join(' ').toLowerCase(), rest = core.split(' ').filter(function (w) { return names.indexOf(w.replace(/s$/, '')) < 0; });
      if (!rest.length) return ['e:' + e.id].concat(e.keys || []);
      var hit = C.searchCards(q, 12).filter(function (h) { var k = h.c[0] + ':' + h.c[1]; return (e.keys || []).indexOf(k) >= 0 || (e.keys || []).indexOf(h.c[1]) >= 0; })[0];
      if (asp) { var ks = JX.aspectCards(e, asp); if (ks.length) return ks.map(function (c) { return c.c.k; }); var el = JX.elsewhere(e, asp); if (el) return [el]; if (/^(?:diagnosis|treatment|complications|prevention|lifecycle)$/.test(asp)) return []; }
      if (hit) return [keyOf(hit.c)];
      return ['e:' + e.id].concat(e.keys || []);
    }
    var hs = C.searchCards(q, 3); if (hs.length && hs[0].s >= .75) return [keyOf(hs[0].c)];
    var L = C.findLecture(core); if (L) { var l = JX.allLecs().filter(function (x) { return x.id === L.id; })[0]; if (l && l.cards[0]) return [l.cards[0].k]; }
    return [];
  }
  function keyOf(c) { return JX.card(c[1]) ? c[1] : c[0] + ':' + c[1]; }
  function here() {   // "this": the last answer or the card on the screen
    if (last && Date.now() - last.t < 60e3 * 20 && C.lastHit && C.lastHit() && C.lastHit().key === cardKeyOf(last.key)) return last.key;
    var k = JX.intent && JX.intent.cardInFocus ? JX.intent.cardInFocus() : null;
    var e = JX.ctx && JX.ctx.ents && JX.ctx.ents[0];
    if (e && e.kind !== 'topic' && k && (e.keys || [])[0] === k && !(C.lectureHere && C.lectureHere())) return 'e:' + e.id;
    return k;
  }
  function explain(q, strict) {   // answer in Arabic; strict: asked for Arabic, so say so when there's nothing to show
    JX.know(function () { C.needSearch(function () { need(function (K) {
      var keys = q ? resolve(q) : [here()].filter(Boolean), have = K ? keys.filter(function (k) { return K[k]; }) : [];
      if (/\b(?:compare|versus|vs|differ\w*|between)\b/.test(q)) have = have.slice(0, 2); else have = have.slice(0, 1);
      if (have.length && show(have, K)) return;
      if (!strict) { th(q, q) || C.think0(q, q); return; }
      if (!q) C.reply('اشرح إيه؟ قولي اسم الموضوع، أو افتح الكارت وقولي: اشرحها بالعربي.');
      else { var e0 = JX.findEnts(q)[0]; if (e0 && JX.aspectOf(q)) th(q, q); else C.reply('الموضوع ده مش موجود في محاضراتك، فمش هخمن. جرب اسمه بالإنجليزي.'); }
    }); }); });
    return true;
  }

  /* ---------- 3. talking about myself, and my short lines, in Arabic ---------- */
  var ME = {
    who: 'أنا ZENO، مساعدك في المذاكرة جوه Level X. اسمي اختصار Zero-barrier Educational Neural Operator. بشرحلك وبختبرك من محاضراتك، وبعملك خطة مذاكرة، وبشغلك التطبيق.',
    name: 'اسمي ZENO، اختصار Zero-barrier Educational Neural Operator.',
    meaning: 'ZENO يعني Zero-barrier Educational Neural Operator. Zero-barrier: اسأل على طول ومفيش حاجة بينك وبين المعلومة. Educational: بعلمك وبختبرك من محاضراتك. Neural Operator: بفهم قصدك وبشغلك التطبيق.',
    old: 'Jarvis كان اسمي الأول. دلوقتي أنا ZENO، بنفس الذاكرة ونفس الإعدادات. وبرد على الاسمين.',
    can: 'بشرحلك أي موضوع في محاضراتك بالعربي أو الإنجليزي، وبقارن بين حاجتين، وبعملك quiz أو clinical case أو امتحان بالأرقام اللي تختارها، وبعملك خطة للامتحان، وبفتح وبقفل أي حاجة في التطبيق، وبفتكر نقط ضعفك.',
    cant: 'مقدرش أجاوب على حاجة مش في محاضراتك، وساعتها هقولك بدل ما أخمن. ومش بشوف حاجة بره التطبيق، وأنا زميل مذاكرة مش دكتور.',
    ai: 'أنا برنامج مش إنسان. شغال على جهازك بقواعدي وبمحاضراتك، فمش بألف معلومات طبية.',
    how: 'بفهم إنت عايز إيه، وبدور عليه في محاضراتك. وبتابع إنت قريت إيه وجاوبت إيه صح، عشان أعرف أراجع معاك إيه. ولو المحاضرات مفيهاش الإجابة بقولك.',
    offline: 'مش محتاج نت عشان أجاوب: المحاضرات والأسئلة على جهازك. المايك بس ممكن يحتاج نت، عشان جهازك هو اللي بيحول صوتك لكلام.',
    privacy: 'بسمعك بس لما تدوس عليا أو على المايك. واللي بتقوله بيفضل على الجهاز ده ومش ببعته لحد.',
    wrong: 'أيوه ممكن أغلط، أو أفهمك غلط. افتح الكارت اللي تحت الإجابة واتأكد، ولو غلطت قولي: ده غلط.',
    howare: 'تمام الحمد لله، وإنت؟ جاهز نذاكر؟', lang: 'أيوه، بفهم العربي المصري، وبشرحلك بيه مع المصطلحات بالإنجليزي عشان الامتحان. الأسئلة بتفضل بالإنجليزي.', age: 'أنا برنامج، فمليش عيد ميلاد. بدأت باسم Jarvis ودلوقتي أنا ZENO.',
    rename: 'اسمي ZENO وهيفضل كده. بس شكلي وصوتي وشخصيتي تقدر تغيرهم من الإعدادات بتاعتي.', better: 'الـ chatbot الكبير يعرف أكتر عن الدنيا. أنا أعرف محاضراتك، وإنت قريت إيه، وبتغلط في إيه، وبشغلك التطبيق. وللامتحان بتاعك ده المفيد.',
    gender: 'ولا ده ولا ده، أنا برنامج. قولي ZENO وخلاص.', life: 'لأ، أنا برنامج: لا أكل ولا نوم ولا أيام وحشة. عشان كده جاهز للمذاكرة في أي وقت.', fav: 'معنديش مفضل. بس أحلى محاضرة هي اللي هتخلصها النهارده.', sure: 'بقول اللي في محاضراتك بس. افتح الكارت اللي تحت الإجابة واتأكد.'
  };
  function made() { return C.H.isMe && C.H.isMe() ? 'إنت اللي عملتني. إنت الـ creator بتاعي.' : 'اللي عمل Level X هو اللي عملني، عشان تذاكر من محاضراتك من غير أي حاجة تعطلك.'; }
  function meAr(k, t, raw) { return k === 'made' ? made() : ME[k] || JX.aboutAr && JX.aboutAr(t, raw) || ''; }
  var LINES = [
    [/^Opening a random lecture: (.+)\.$/, 'فتحتلك محاضرة عشوائية: $1.'], [/^Opening a random (.+) lecture: (.+)\.$/, 'فتحتلك محاضرة $1 عشوائية: $2.'], [/^Opening (.+)\.$/, 'بفتحلك $1.'], [/^Closed (.+)\.$/, 'قفلت $1.'], [/^Here it is\.$/, 'اتفضل.'], [/^Done\.$/, 'تم.'], [/^Okay\.$/, 'تمام.'], [/^Yes\?$/, 'نعم؟'], [/^Right here\.$|^I'm right here\.$/, 'أنا هنا.'],
    [/^(?:You're welcome\.|Any time[.!]|My pleasure\.|Happy to help!|Noted\. Back to work\.|I know\. I'm wonderful\.)$/, 'العفو، تحت أمرك.'], [/^"?the .+ fits (\d+) things in your lectures\. Which one\? (.+)$/, 'عندك $1 حاجات بالاسم ده. أنهي واحدة؟ $2'],
    [/^"(.+?)" fits (\d+) things in your lectures\. Which one\? (.+)$/, 'عندك $2 حاجات اسمها "$1". أنهي واحدة؟ $3'], [/^I'm not sure what you mean\. The closest things in your lectures are (.+?)\. Tap one.*$/, 'مش متأكد قصدك إيه. أقرب حاجة في محاضراتك: $1. دوس على واحدة.'],
    [/^Your lectures don't cover the (.+?) of (.+?), so I won't guess\..*$/, 'محاضراتك مفيهاش $1 بتاع $2، فمش هخمن.'], [/^What should I explain\?.*$/, 'أشرحلك إيه؟'], [/^(?:Glad it helped\.|Thanks\. Next\?|Good\. Keep going\?)$/, 'حبيبي. نكمل؟'],
    [/^(\d+) questions? on (.+?)\. Answer with the letter, or say skip\.$/, '$1 أسئلة على $2. جاوب بالحرف، أو قول skip.'], [/^Quiz stopped\. You got (\d+) of (\d+)\.$/, 'وقفت الأسئلة. جبت $1 من $2.'],
    [/^Which lecture\?$/, 'أنهي محاضرة؟'], [/^You haven't opened a lecture yet\..*$/, 'لسه مفتحتش أي محاضرة. قولي: افتح المعدة.'], [/^Your subjects\.$/, 'المواد بتاعتك.'], [/^The exams\.$/, 'الامتحانات.'], [/^The question bank\.$/, 'بنك الأسئلة.'], [/^The shop\.$/, 'المتجر.'], [/^Your profile\.$/, 'البروفايل بتاعك.'],
    [/^My modes\. .*$/, 'دي الـ modes بتاعتي، دوس على واحدة. هتلاقيها دايما تحت الكورة بتاعتي فوق الشات.'], [/^Your chats\. .*$/, 'الشاتات بتاعتك. هتلاقيها تحت الكورة بتاعتي فوق الشات.'], [/^Your dashboard\. .*$/, 'الـ dashboard بتاعك. هتلاقيه تحت الكورة بتاعتي فوق الشات.'], [/^My settings\. .*$/, 'الإعدادات بتاعتي. هتلاقيها تحت الكورة بتاعتي فوق الشات.'],
    [/^Speaker mode on\..*$/, 'هقرالك كل حاجة بصوت.'], [/^(?:Speaker mode off|Okay, quiet)\..*$/, 'تمام، ساكت. مش هتكلم غير لما تدوس على السماعة.'], [/^Sorry\. What did you want\?.*$/, 'آسف. كنت عايز إيه؟ قولها بطريقة تانية وهفتكرها.'],
    [/^(?:You've answered (\d+) questions? today \((\d+) right\)\. )?Tired brains still learn a little\. What suits you\? (.+)$/, function (m, n, r, o) { return (n ? 'جاوبت ' + n + ' سؤال النهارده، منهم ' + r + ' صح. ' : '') + 'حتى وإنت تعبان مخك بيتعلم شوية. تحب إيه؟ ' + o; }],
    [/^Let's make it a game instead\. (.+)$/, 'طب يلا نخليها لعبة. $1'], [/^Then let's not study\. Let's do one tiny thing, and you can stop after it\. (.+)$/, 'ماشي، بلاش مذاكرة. حاجة واحدة صغيرة بس، وبعدها اقف لو عايز. $1'],
    [/^That's a normal feeling, and it gets smaller with a plan\. Here's where you really are: (.*?)What would help most\? (.+)$/, function (m, f, o) { return 'القلق ده طبيعي، وبيقل لما يبقى فيه خطة. إنت واقف فين: ' + f.replace(/(\d+) cards are left across (\d+) lectures\./, 'فاضل $1 كارت في $2 محاضرة.').replace(/You've read every lecture\./, 'خلصت كل المحاضرات.').replace(/ is in (\d+) days\./, ' بعد $1 يوم.').replace(/ is tomorrow\./, ' بكرة.').replace(/ is today\./, ' النهارده.') + 'إيه اللي يساعدك أكتر؟ ' + o; }],
    [/^(?:Today you've got (\d+) of (\d+) right(?:, and (.+?) is the hard one \((.+?)\))?\. That's exactly where the learning happens\.|It's supposed to feel hard: that's your memory working\.) How do you want to go on\? (.+)$/, function (m, r, n, e, w, o) { return (n ? 'النهارده جبت ' + r + ' من ' + n + (e ? '، وأصعب حاجة معاك ' + e : '') + '. ' : '') + 'الصعوبة دي معناها إن مخك شغال. نكمل إزاي؟ ' + o; }],
    [/^Rest is part of it\..*$/, 'الراحة جزء من المذاكرة. كله محفوظ، أشوفك بكرة.'], [/^Good call\. Five minutes, then come back\.$/, 'فكرة حلوة. خمس دقايق وارجعلي.'], [/^Fair\. Tomorrow, one card\. Deal\.$/, 'ماشي. بكرة كارت واحد. اتفقنا.'],
    [/^(?:Hey|Hi|Hello|Good to see you|Oh, you're back|At your service)\b.*$/, 'أهلا! هنذاكر إيه النهارده؟'], [/^Time to work\b.*$/, 'يلا بينا. هنذاكر إيه؟'], [/^It's from your lecture (.+), the card "(.+)"\. Open it and check\.$/, 'دي من محاضرة $1، الكارت "$2". افتحه واتأكد.']
  ];
  function arOn() { return cfg.lang === 'ar' || turn.typed && Date.now() - turn.t < 20e3; }
  JX.arLine = function (text) {
    if (!arOn() || AR.test(text)) return null;
    for (var i = 0; i < LINES.length; i++) if (LINES[i][0].test(text)) return text.replace(LINES[i][0], LINES[i][1]);
    return null;
  };
  JX.micAr = function () { return cfg.mic === 'ar'; };

  /* ---------- the order: Arabic first, then the rest of ZENO ---------- */
  var IN_AR = /\s*\b(?:(?:in|to|into|with|using|by) )?(?:egyptian |simple |the )?(?:arabic|arabi|araby|egyptian)(?: (?:language|please|pls|slang))?\b\s*/, IN_EN = /\s*\b(?:in|to|into|back to) english\b\s*/;
  var ASKQ = /^(?:what|whats|why|how|where|who|when|which|explain|describe|define|tell me about|give me|compare|teach me about|summari[sz]e)\b/;
  function setLang(ar) {
    cfg.lang = ar ? 'ar' : 'en'; JX.saveCfg();
    turn = { typed: ar, ask: false, t: Date.now() };
    if (ar) C.reply('تمام، من هنا ورايح هشرحلك بالعربي مع المصطلحات بالإنجليزي. عايز ترجع؟ قولي: speak English.'); else C.reply('Back to English.');
  }
  function sayIt(t) {   // "say it out loud": my last answer; "read this card out loud": the card you're on
    if (/\bcard\b/.test(t) || / this\b/.test(t) && C.lectureHere && C.lectureHere() && !(last && Date.now() - last.t < 5 * 60e3)) { C.think0('read this card out loud', 'read this card out loud'); return; }
    var p = C.lastSay && C.lastSay();
    if (!p) { C.reply('There\'s nothing to read yet. Ask me something first.'); return; }
    C.sayLine(p);
  }
  var SAYIT = /^(?:please )?(?:can you )?(?:say|read|speak|play|tell me)(?: (?:it|that|this|them|your (?:last )?(?:answer|message|reply)|the (?:last )?(?:answer|message|reply)|this card|the card))?(?: again)?(?: to me)? (?:out ?loud|aloud|loudly|out)(?: again)?(?: please)?$|^(?:say|speak) (?:it|that)$|^out loud$/;
  var th = JX.think;
  JX.think = function (t, raw) {
    var r0 = C.norm(raw || t || '');
    if (Date.now() - turn.t > 20e3) turn = { typed: false, ask: false, t: 0 };
    if (!t) return th(t, raw);
    if (turn.miss && /zzarabicmiss/.test(t)) { C.reply('مش فاهم قصدك. قولها بطريقة تانية، أو اكتب اسم الموضوع بالإنجليزي.'); C.setChips(['اشرح peptic ulcer', 'اذاكر ايه؟', 'تقدر تعمل ايه؟']); return true; }
    if (SAYIT.test(t) || SAYIT.test(r0)) { sayIt(t); return true; }
    if (/^(?:speak|talk|answer|reply|explain|respond)(?: to me| with me| everything| always)?(?: (?:in|with))? (?:egyptian )?arabic(?: (?:please|always|from now on|to me|mode))*$|^arabic (?:mode|on)$|^(?:turn on|switch to) arabic(?: mode)?$/.test(t) && !/^explain in arabic$/.test(t)) { setLang(true); return true; }
    if (/^(?:speak|talk|answer|reply|explain|respond|go|switch)(?: to me| with me| everything| always)?(?: (?:in|with|back to|to))* english(?: (?:please|always|from now on|to me|mode))*$|^english (?:mode|on)$|^(?:turn off|stop) arabic(?: mode)?$|^arabic off$/.test(t)) { setLang(false); return true; }
    var md = JX.mode && JX.mode();
    if (md && md.scope !== 'exam' && turn.typed && last && Date.now() - last.t < 3 * 60e3 && /^(?:i dont get it|got it)$/.test(t)) {   // about the Arabic explanation I just gave in the middle of a lesson
      if (t === 'got it') C.reply('حلو! نرجع للدرس، والسؤال اللي فوق مستنيك.'); else need(function (K) { if (K) again(K); });
      return true;
    }
    if (md && (md.scope === 'exam' || !(turn.typed && ASKQ.test(t) || turn.ask || IN_AR.test(t)))) return th(t, raw);   // in a lesson an Arabic question gets its answer; in an exam or with a patient it stays theirs
    var inAr = IN_AR.test(t) && !/\b(?:speak|understand|know|talk)\b.*arabic/.test(t);
    if (IN_EN.test(t) || turn.en) {   // "in english": the same thing, the ordinary answer
      var q0 = t.replace(IN_EN, ' ').trim(), tt = last && titleOf(last.key);
      turn.typed = false;
      if (!q0 || /^(?:explain|say|show|tell|this|it|that)(?: (?:me|it|this|that))*$/.test(q0)) { if (!tt) return th(t, raw); q0 = /^e:/.test(last.key) ? 'what is ' + tt[0].toLowerCase() : ''; if (!q0) { english(last.key); return true; } }
      return th(q0, q0) || (C.think0(q0, q0), true);
    }
    if (inAr || turn.ask) {
      if (JX.pending && JX.pending()) JX.cancelPending();
      var q = t.replace(IN_AR, ' ').replace(/\s+/g, ' ').trim();
      if (/^(?:(?:can|could) you )?(?:please )?(?:explain|say|translate|repeat|tell|give|show|put|write|describe|do|what is|what does)?(?: (?:me|it|this|that|them|this card|the card|the answer|your answer|again|same|the same|this mean|that mean|it mean))*$/.test(q)) return explain('', true);
      var ab = JX.about && JX.about(q, q), at = ab && meAr(ab, q, q); if (at) { turn.typed = true; C.reply(at); return true; }
      return explain(q.replace(/^(?:translate|say)\b/, 'explain'), true);
    }
    if (arOn() && !(JX.pending && JX.pending())) {
      var k = JX.about ? JX.about(t, raw) : ''; if (k === 'modes' || k === 'menu') return th(t, raw);   // it opens something; LINES says it in Arabic
      var kt = k && meAr(k, t, raw); if (kt) { C.reply(kt); C.setChips(k === 'can' || k === 'use' ? ['اشرحلي peptic ulcer', 'اختبرني', 'اذاكر ايه؟'] : ['تقدر تعمل ايه؟', 'اذاكر ايه؟']); return true; }
      var just = last && Date.now() - last.t < 20 * 60e3 && !C.quizOn();   // we're in the middle of an explanation
      if (just && (/^next(?: one| card)?$|^(?:tell me )?more$/.test(t) || /^(?:yes|ok|continue)$/.test(t) && last.ask)) {
        var nk = nextKey(last.key);
        if (!nk) { C.reply('ده آخر كارت في المحاضرة. أختبرك فيها؟'); C.setChips(['Quiz me', 'اذاكر ايه؟']); return true; }
        need(function (K) { var k1 = nk, i = 0; while (K && k1 && !K[k1] && i++ < 9) k1 = nextKey(k1); if (K && k1 && K[k1]) show([k1], K, 'next'); else C.reply('مفيش شرح بالعربي للي بعده.'); });
        return true;
      }
      if (just && /^(?:got it|yes|ok|clear|i get it|i understand)$/.test(t)) { last.ask = 1; last.t = Date.now(); C.reply(C.pick(['حلو أوي! نكمل ولا أختبرك؟', 'عاش! نكمل ولا أسألك فيها؟', 'جميل. نكمل ولا سؤال سريع؟'])); C.setChips(['كمل', 'اختبرني', 'خلاص']); return true; }
      if (just && /^(?:i dont (?:get it|understand|get this)|no|not really)$/.test(t)) { need(function (K) { if (K) again(K); else th(t, raw); }); return true; }
      if (just && last.ask && /^quiz me$/.test(t)) { var qe = JX.ctx && JX.ctx.ents && JX.ctx.ents[0], cq = JX.card(cardKeyOf(last.key)); last.ask = 0; return th('quiz me on ' + (qe ? qe.sh.toLowerCase() : JX.nrm(cq.l.t)), 'quiz me on ' + (qe ? qe.sh : cq.l.t)); }
      if (/^explain (?:this|it)$|^i dont get it$/.test(t) && here()) return explain('', true);
      if (ASKQ.test(t) && !/^(?:what should|what next|what can|what do you|what are my|how am i|how are you|give me a|why$|what time|what day)/.test(t)) return explain(t, false);
    }
    return th(t, raw);
  };
  function english(key) {   // the card's own English lines, as an answer
    var cd = JX.card(cardKeyOf(key)); if (!cd) return;
    var pl = C.points(cd.c.x);
    C.replyHtml(C.ansCard(cd.c.t, cd.l.t, pl, JX.link(cd.l.id, cd.c.k, 'Open the card')), C.ansSay(cd.c.t, pl), null, 'long');
  }
  var rew0 = JX.rewind;
  JX.rewind = function () { last = null; return rew0 ? rew0.apply(JX, arguments) : undefined; };   // a message was edited: what came after it never happened
  var int0 = JX.interrupt;
  if (int0) JX.interrupt = function (t, raw) {   // mid-quiz: "say it out loud" reads the question
    if (SAYIT.test(t)) { sayIt(t); return true; }
    return int0.apply(JX, arguments);
  };
  var und0 = JX.understand;
  JX.understand = function (t, raw) {
    if (turn.miss && /zzarabicmiss/.test(t)) return '';
    if (SAYIT.test(t)) return '';
    if (!(JX.mode && JX.mode()) && (turn.ask || IN_AR.test(t))) { var e = JX.findEnts ? JX.findEnts(t)[0] : null; return 'Explain in Arabic' + (e ? ' · ' + e.sh : ''); }
    return und0 ? und0.apply(JX, arguments) : '';
  };
  JX.arabic = { on: arOn, topic: topic, nz: nz, resolve: resolve, sounds: sounds, need: need, state: function () { return { turn: turn, last: last }; }, _reset: function () { cfg.lang = 'en'; cfg.mic = 'en'; JX.saveCfg(); last = null; turn = { t: 0 }; } };
})();
