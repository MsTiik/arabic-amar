import type { LevelTwoLessonNotes, NoteItem, PracticeQuestion } from "@/data/level-two-lesson-notes";
import { noteItems as items, noteRows as rows } from "@/data/note-rows";

const n = (arabic: string, transliteration: string, english: string): NoteItem => ({ arabic, transliteration, english });

const q = (
  id: string,
  ask: string,
  options: string,
  answer: string,
  why: string,
  extra: { stem?: string; result?: NoteItem } = {},
): PracticeQuestion => ({ id, ask, options: items(options), answer, why, ...extra });

export const LEVEL_TWO_FAMILY_JOBS_STUDY: LevelTwoLessonNotes = {
  slug: "family-jobs-and-study",
  lesson: 20,
  title: "Family, jobs and study",
  shortTitle: "Family, jobs and study",
  titleArabic: "الأُسْرَةُ وَالعَمَلُ وَالدِّرَاسَةُ",
  description:
    "The words of Lessons 20 to 24: the family, people’s jobs and where they work, schools, colleges and school subjects, each with its plural. Read about Khalid’s family and the class dialogue “What do you want to be?”, then say what you want to be and why, with the verbs that go with it all.",
  source: "Lessons 20 to 24 class boards, Ustadh Abdulrahman Hassan; missing plurals and verb forms supplied from standard usage",
  reviewStatus: "normalised",
  sections: [
    {
      id: "family",
      label: "The family",
      part: 1,
      title: "The family",
      heading: n("الأُسْرَةُ", "al-usrah", "the family"),
      intro: "Family words with their plurals, and how to say whose father, mother or brother someone is.",
      blocks: [
        {
          kind: "table",
          id: "family-words",
          layout: "table",
          columns: ["Singular", "Plural"],
          rows: rows(`
            أُسْرَة | usrah | family || أُسَر | usar | families
            فَرْد | fard | member, individual || أَفْرَاد | afrād | members, individuals
            أَب | ab | father || آبَاء | ābāʾ | fathers
            أُمّ | umm | mother || أُمَّهَات | ummahāt | mothers
            أَخ | akh | brother || إِخْوَة | ikhwah | brothers, siblings
            أُخْت | ukht | sister || أَخَوَات | akhawāt | sisters
            طِفْل | ṭifl | child || أَطْفَال | aṭfāl | children`),
        },
        {
          kind: "table",
          id: "older-younger",
          title: "Older and younger",
          columns: ["Man or boy", "Woman or girl"],
          rows: rows(`
            أَخٌ كَبِيرٌ | akhun kabīr | an older brother || أُخْتٌ كَبِيرَةٌ | ukhtun kabīrah | an older sister
            أَخٌ صَغِيرٌ | akhun ṣaghīr | a younger brother || أُخْتٌ صَغِيرَةٌ | ukhtun ṣaghīrah | a younger sister
            الأَخُ الكَبِيرُ | al-akhu l-kabīr | the older brother || الأُخْتُ الكَبِيرَةُ | al-ukhtu l-kabīrah | the older sister`),
        },
        {
          kind: "examples",
          id: "family-board",
          title: "Who is it?",
          items: items(`
            مَا الأُسْرَةُ؟ | mā l-usrah? | What is the family?
            أَبٌ وَأُمٌّ وَأَخٌ وَأُخْتٌ. | abun wa-ummun wa-akhun wa-ukht. | A father, a mother, a brother and a sister.
            عَبْدُ اللهِ أَبُو النَّبِيِّ مُحَمَّدٍ ﷺ. | ʿabdu llāhi abū n-nabiyyi muḥammad ﷺ. | ʿAbdullāh is the father of the Prophet Muḥammad ﷺ.
            مَنْ أُمُّ النَّبِيِّ مُحَمَّدٍ ﷺ؟ | man ummu n-nabiyyi muḥammad ﷺ? | Who is the mother of the Prophet Muḥammad ﷺ?
            آمِنَةُ أُمُّ النَّبِيِّ ﷺ. | āminatu ummu n-nabiyy ﷺ. | Āminah is the mother of the Prophet ﷺ.
            حَمْزَةُ أَخُو العَبَّاسِ. | ḥamzatu akhū l-ʿabbās. | Ḥamzah is the brother of al-ʿAbbās.`),
        },
        {
          kind: "bullets",
          id: "family-notes",
          items: [
            "“Father of” is أَبُو and “brother of” is أَخُو, with a long و: أَبُو النَّبِيِّ، أَخُو العَبَّاسِ. After a word like عَنْ or in “… of the father of …” they become أَبِي and أَخِي: خُطَبُ أَبِي بَكْرٍ.",
            "أُمّ does not change like this: أُمُّ النَّبِيِّ.",
            "أَخِي also means “my brother”, أَبِي “my father”, أُمِّي “my mother” and أُخْتِي “my sister”.",
          ],
        },
      ],
    },
    {
      id: "khalids-family",
      label: "Khalid’s family",
      part: 1,
      title: "Reading: Khalid’s family",
      heading: n("أُسْرَةُ خَالِدٍ", "usratu khālid", "Khalid’s family"),
      intro: "Tap any word for its meaning, then answer the questions. The first question, مِمَّنْ, is مِنْ and مَنْ joined together: “of whom?”",
      blocks: [{ kind: "reading", id: "khalids-family-reading", slug: "khalids-family" }],
    },
    {
      id: "zayds-family",
      label: "Zayd’s family",
      part: 1,
      title: "Zayd talks about his family",
      heading: n("اِسْتَمِعْ!", "istamiʿ!", "listen!"),
      intro: "The teacher read this one out for the class to listen to. Use it as a model for talking about your own family.",
      blocks: [
        {
          kind: "examples",
          id: "zayd-text",
          title: "Zayd’s family",
          items: items(`
            اِسْمِي زَيْدٌ. أُسْرَتِي صَغِيرَةٌ. | ismī zayd. usratī ṣaghīrah. | My name is Zayd. My family is small.
            تَتَكَوَّنُ مِنْ سِتَّةِ أَفْرَادٍ. | tatakawwanu min sittati afrād. | It is made up of six members.
            يَعْمَلُ أَبِي مُحَاسِبًا فِي البَنْكِ الإِسْلَامِيِّ. | yaʿmalu abī muḥāsiban fī l-banki l-islāmī. | My father works as an accountant in the Islamic bank.
            تَعْمَلُ أُمِّي رَبَّةَ بَيْتٍ. | taʿmalu ummī rabbata bayt. | My mother is a housewife.
            أَخِي يَعْمَلُ تَاجِرًا. | akhī yaʿmalu tājiran. | My brother works as a merchant.
            أُخْتِي طَالِبَةٌ فِي كُلِّيَّةِ الطِّبِّ. | ukhtī ṭālibatun fī kulliyyati ṭ-ṭibb. | My sister is a student at the college of medicine.
            أَنَا طَالِبٌ فِي المَدْرَسَةِ الإِعْدَادِيَّةِ. | anā ṭālibun fī l-madrasati l-iʿdādiyyah. | I am a student at middle school.
            أُخْتِي الصَّغِيرَةُ عُمْرُهَا سَنَتَانِ. | ukhtī ṣ-ṣaghīratu ʿumruhā sanatān. | My younger sister is two years old.
            تَذْهَبُ إِلَى رَوْضَةِ الأَطْفَالِ. | tadhhabu ilā rawḍati l-aṭfāl. | She goes to kindergarten.`),
        },
        {
          kind: "examples",
          id: "zayd-words",
          title: "Other words in this part",
          items: items(`
            عُمْر / أَعْمَار | ʿumr / aʿmār | age / ages
            سَنَة / سَنَوَات | sanah / sanawāt | year / years`),
        },
      ],
    },
    {
      id: "jobs",
      label: "Jobs",
      part: 2,
      title: "People’s jobs",
      heading: n("مَنْ هَذَا؟ وَمَنْ هَذِهِ؟", "man hādhā? wa-man hādhih?", "who is this (m.)? and who is this (f.)?"),
      intro: "Ask مَنْ هَذَا؟ about a man and مَنْ هَذِهِ؟ about a woman. Almost every job becomes feminine by adding ة.",
      blocks: [
        {
          kind: "table",
          id: "jobs-table",
          layout: "table",
          columns: ["Man", "Woman", "Plural"],
          rows: rows(`
            طَبِيب | ṭabīb | doctor || طَبِيبَة | ṭabībah | doctor (f.) || أَطِبَّاء | aṭibbāʾ | doctors
            مُهَنْدِس | muhandis | engineer || مُهَنْدِسَة | muhandisah | engineer (f.) || مُهَنْدِسُونَ | muhandisūn | engineers
            مُدَرِّس | mudarris | teacher || مُدَرِّسَة | mudarrisah | teacher (f.) || مُدَرِّسُونَ | mudarrisūn | teachers
            مُعَلِّم | muʿallim | teacher || مُعَلِّمَة | muʿallimah | teacher (f.) || مُعَلِّمُونَ | muʿallimūn | teachers
            أُسْتَاذ | ustādh | teacher, professor || أُسْتَاذَة | ustādhah | teacher, professor (f.) || أَسَاتِذَة | asātidhah | teachers, professors
            مُحَاسِب | muḥāsib | accountant || مُحَاسِبَة | muḥāsibah | accountant (f.) || مُحَاسِبُونَ | muḥāsibūn | accountants
            مُمَرِّض | mumarriḍ | nurse || مُمَرِّضَة | mumarriḍah | nurse (f.) || مُمَرِّضُونَ | mumarriḍūn | nurses
            صَيْدَلِيّ | ṣaydaliyy | pharmacist || صَيْدَلِيَّة | ṣaydaliyyah | pharmacist (f.) || صَيَادِلَة | ṣayādilah | pharmacists
            مُحَامٍ | muḥāmin | lawyer || مُحَامِيَة | muḥāmiyah | lawyer (f.) || مُحَامُونَ | muḥāmūn | lawyers
            قَاضٍ | qāḍin | judge || قَاضِيَة | qāḍiyah | judge (f.) || قُضَاة | quḍāh | judges
            صَحَفِيّ | ṣaḥafiyy | journalist || صَحَفِيَّة | ṣaḥafiyyah | journalist (f.) || صَحَفِيُّونَ | ṣaḥafiyyūn | journalists
            دِبْلُومَاسِيّ | diblūmāsiyy | diplomat || دِبْلُومَاسِيَّة | diblūmāsiyyah | diplomat (f.) || دِبْلُومَاسِيُّونَ | diblūmāsiyyūn | diplomats
            مُتَرْجِم | mutarjim | translator || مُتَرْجِمَة | mutarjimah | translator (f.) || مُتَرْجِمُونَ | mutarjimūn | translators
            مُبَرْمِج | mubarmij | programmer || مُبَرْمِجَة | mubarmijah | programmer (f.) || مُبَرْمِجُونَ | mubarmijūn | programmers
            عَالِم | ʿālim | scholar || عَالِمَة | ʿālimah | scholar (f.) || عُلَمَاء | ʿulamāʾ | scholars
            مُحَفِّظ | muḥaffiẓ | teacher of memorisation || مُحَفِّظَة | muḥaffiẓah | teacher of memorisation (f.) || مُحَفِّظُونَ | muḥaffiẓūn | teachers of memorisation
            عَامِل | ʿāmil | worker || عَامِلَة | ʿāmilah | worker (f.) || عُمَّال | ʿummāl | workers
            سَائِق | sāʾiq | driver || سَائِقَة | sāʾiqah | driver (f.) || سَائِقُونَ | sāʾiqūn | drivers
            تَاجِر | tājir | merchant, trader || تَاجِرَة | tājirah | merchant, trader (f.) || تُجَّار | tujjār | merchants, traders
            خَيَّاط | khayyāṭ | tailor || خَيَّاطَة | khayyāṭah | tailor, seamstress (f.) || خَيَّاطُونَ | khayyāṭūn | tailors
            طَالِب | ṭālib | student || طَالِبَة | ṭālibah | student (f.) || طُلَّاب | ṭullāb | students
            تِلْمِيذ | tilmīdh | pupil || تِلْمِيذَة | tilmīdhah | pupil (f.) || تَلَامِيذ | talāmīdh | pupils`),
        },
        {
          kind: "table",
          id: "job-phrases",
          title: "Jobs made of two words",
          columns: ["One", "More than one"],
          rows: rows(`
            رَبَّةُ بَيْتٍ | rabbatu bayt | housewife || رَبَّاتُ بُيُوتٍ | rabbātu buyūt | housewives
            رَبَّةُ مَنْزِلٍ | rabbatu manzil | housewife || رَبَّاتُ مَنَازِلَ | rabbātu manāzil | housewives
            عَامِلُ نَظَافَةٍ | ʿāmilu naẓāfah | cleaner || عُمَّالُ نَظَافَةٍ | ʿummālu naẓāfah | cleaners
            سَائِقُ قِطَارٍ | sāʾiqu qiṭār | train driver || سَائِقُو قِطَارَاتٍ | sāʾiqū qiṭārāt | train drivers
            مُهَنْدِسُ سَيَّارَاتٍ | muhandisu sayyārāt | car engineer || مُهَنْدِسُو سَيَّارَاتٍ | muhandisū sayyārāt | car engineers
            طَالِبُ عِلْمٍ | ṭālibu ʿilm | student of knowledge || طُلَّابُ عِلْمٍ | ṭullābu ʿilm | students of knowledge
            أُسْتَاذُ جَامِعَةٍ | ustādhu jāmiʿah | university professor || أَسَاتِذَةُ جَامِعَةٍ | asātidhatu jāmiʿah | university professors`),
        },
        {
          kind: "bullets",
          id: "jobs-notes",
          items: [
            "قَاضٍ (a judge) and مُحَامٍ (a lawyer) end in a root letter ي that hides when there is no ال: هَذَا قَاضٍ. It comes back with ال (القَاضِي، المُحَامِي) and before fatḥatayn (قَاضِيًا، مُحَامِيًا).",
            "صَحَفِيّ ends in a doubled ي, so with fatḥatayn it is صَحَفِيًّا. The ي of مُحَامِيًا is never doubled.",
            "You will also hear صُحُفِيّ for a journalist. Both are used.",
            "A word that drops its ن before another noun: مُهَنْدِسُونَ but مُهَنْدِسُو سَيَّارَاتٍ, سَائِقُونَ but سَائِقُو قِطَارَاتٍ.",
          ],
        },
        {
          kind: "practice",
          id: "jobs-practice",
          title: "Who is this?",
          questions: [
            q("job-judge", "He sits in court and gives the ruling. مَنْ هَذَا؟", `
              هَذَا القَاضِي. | hādhā l-qāḍī. | ✗ with ال this is “this judge”
              هَذَا قَاضٍ. | hādhā qāḍin. | This is a judge.
              هَذِهِ قَاضِيَةٌ. | hādhihi qāḍiyah. | ✗ this is a woman judge`, "هَذَا قَاضٍ.", "قَاضٍ loses its ي when it has no ال and is the subject or the answer."),
            q("job-nurse", "She looks after the patients in the hospital. مَنْ هَذِهِ؟", `
              هَذِهِ مُمَرِّضَةٌ. | hādhihi mumarriḍah. | This is a nurse (f.).
              هَذَا مُمَرِّضٌ. | hādhā mumarriḍ. | ✗ this is a man
              هَذِهِ خَيَّاطَةٌ. | hādhihi khayyāṭah. | ✗ this is a seamstress`, "هَذِهِ مُمَرِّضَةٌ.", "A woman takes هَذِهِ and the ة ending."),
            q("job-tailor", "He sews clothes. مَنْ هَذَا؟", `
              هَذَا تَاجِرٌ. | hādhā tājir. | ✗ this is a merchant
              هَذَا سَائِقٌ. | hādhā sāʾiq. | ✗ this is a driver
              هَذَا خَيَّاطٌ. | hādhā khayyāṭ. | This is a tailor.`, "هَذَا خَيَّاطٌ.", "خَيَّاط comes from the verb يَخِيطُ (he sews) and خَيْط (thread)."),
            q("job-doctors", "What is the plural of طَبِيب?", `
              طَبِيبَات | ṭabībāt | ✗ these are women doctors
              أَطِبَّاء | aṭibbāʾ | doctors
              طُلَّاب | ṭullāb | ✗ students`, "أَطِبَّاء", "طَبِيب has the broken plural أَطِبَّاء."),
            q("job-workers", "What is the plural of عَامِل?", `
              عُمَّال | ʿummāl | workers
              أَعْمَال | aʿmāl | ✗ this is the plural of عَمَل (work)
              عُلَمَاء | ʿulamāʾ | ✗ scholars`, "عُمَّال", "عَامِل, عُمَّال has the same pattern as تَاجِر, تُجَّار and طَالِب, طُلَّاب."),
          ],
        },
      ],
    },
    {
      id: "workplaces",
      label: "Where they work",
      part: 2,
      title: "Where people work",
      heading: n("أَيْنَ يَعْمَلُ؟", "ayna yaʿmal?", "where does he work?"),
      intro: "The job after يَعْمَلُ takes a fatḥah ending: يَعْمَلُ طَبِيبًا, “he works as a doctor”.",
      blocks: [
        {
          kind: "table",
          id: "workplace-words",
          layout: "table",
          columns: ["Singular", "Plural"],
          rows: rows(`
            مُسْتَشْفًى | mustashfan | hospital || مُسْتَشْفَيَات | mustashfayāt | hospitals
            مَدْرَسَة | madrasah | school || مَدَارِس | madāris | schools
            جَامِعَة | jāmiʿah | university || جَامِعَات | jāmiʿāt | universities
            مَحْكَمَة | maḥkamah | court || مَحَاكِم | maḥākim | courts
            دُكَّان | dukkān | shop || دَكَاكِين | dakākīn | shops
            سُوق | sūq | market || أَسْوَاق | aswāq | markets
            بَنْك | bank | bank || بُنُوك | bunūk | banks
            مَحَطَّة | maḥaṭṭah | station || مَحَطَّات | maḥaṭṭāt | stations
            شَارِع | shāriʿ | street || شَوَارِع | shawāriʿ | streets
            سَيَّارَة | sayyārah | car || سَيَّارَات | sayyārāt | cars
            قِطَار | qiṭār | train || قِطَارَات | qiṭārāt | trains`),
        },
        {
          kind: "examples",
          id: "workplace-sentences",
          title: "Questions and answers",
          items: items(`
            أَيْنَ الطَّبِيبُ؟ | ayna ṭ-ṭabīb? | Where is the doctor?
            الطَّبِيبُ فِي المُسْتَشْفَى. | aṭ-ṭabību fī l-mustashfā. | The doctor is in the hospital.
            أَيْنَ يَعْمَلُ أَخِي؟ | ayna yaʿmalu akhī? | Where does my brother work?
            يَعْمَلُ أَخِي طَبِيبًا فِي مُسْتَشْفًى. | yaʿmalu akhī ṭabīban fī mustashfā. | My brother works as a doctor in a hospital.
            يَعْمَلُ أَخِي فِي دُكَّانٍ لِتِجَارَةِ السَّيَّارَاتِ. | yaʿmalu akhī fī dukkānin li-tijārati s-sayyārāt. | My brother works in a car dealer’s shop.
            مَاذَا يَعْمَلُ خَالِدٌ؟ | mādhā yaʿmalu khālid? | What does Khalid do (for work)?
            يَعْمَلُ خَالِدٌ مُهَنْدِسَ سَيَّارَاتٍ. | yaʿmalu khālidun muhandisa sayyārāt. | Khalid works as a car engineer.
            يَعْمَلُ زَيْدٌ عَامِلَ نَظَافَةٍ. | yaʿmalu zaydun ʿāmila naẓāfah. | Zayd works as a cleaner.
            عُمَّالُ النَّظَافَةِ يُنَظِّفُونَ الشَّوَارِعَ. | ʿummālu n-naẓāfati yunaẓẓifūna sh-shawāriʿ. | The cleaners clean the streets.
            مَاذَا تَعْمَلُ أُخْتُكَ؟ | mādhā taʿmalu ukhtuk? | What does your sister do?
            أُخْتِي فَاطِمَةُ طَالِبَةٌ. | ukhtī fāṭimatu ṭālibah. | My sister Fatimah is a student.`),
        },
        {
          kind: "bullets",
          id: "workplace-notes",
          items: [
            "One word: يَعْمَلُ طَبِيبًا with fatḥatayn. Two words (“… of …”): يَعْمَلُ مُهَنْدِسَ سَيَّارَاتٍ with a single fatḥah, because the first word of an iḍāfa never takes tanwīn.",
            "مُسْتَشْفًى is “a hospital”; with ال it is المُسْتَشْفَى. Its last letter is written ى and said as a long ā.",
          ],
        },
        {
          kind: "practice",
          id: "workplace-practice",
          title: "Correct the sentence",
          intro: "In class these sentences had the wrong place. Choose the place that makes sense.",
          questions: [
            q("place-doctor", "Not in the market! Where does a doctor work?", `
              المُسْتَشْفَى | al-mustashfā | the hospital
              السُّوقِ | as-sūqi | ✗ the market
              المَحْكَمَةِ | al-maḥkamati | ✗ the court`, "المُسْتَشْفَى", "A doctor (طَبِيب) works in the hospital.", {
              stem: "يَعْمَلُ أَخِي طَبِيبًا فِي ___.",
              result: n("يَعْمَلُ أَخِي طَبِيبًا فِي المُسْتَشْفَى.", "yaʿmalu akhī ṭabīban fī l-mustashfā.", "My brother works as a doctor in the hospital."),
            }),
            q("place-teacher", "Not in the hospital! Where does a teacher work?", `
              المُسْتَشْفَى | al-mustashfā | ✗ the hospital
              المَدْرَسَةِ | al-madrasati | the school
              مَحَطَّةِ القِطَارِ | maḥaṭṭati l-qiṭār | ✗ the train station`, "المَدْرَسَةِ", "A teacher (مُدَرِّس) works in the school (مَدْرَسَة). Both come from دَرَسَ.", {
              stem: "المُدَرِّسُ يَعْمَلُ فِي ___.",
              result: n("المُدَرِّسُ يَعْمَلُ فِي المَدْرَسَةِ.", "al-mudarrisu yaʿmalu fī l-madrasah.", "The teacher works in the school."),
            }),
            q("place-judge", "Where does a judge work?", `
              المَحْكَمَةِ | al-maḥkamati | the court
              المُسْتَشْفَى | al-mustashfā | ✗ the hospital
              المَدْرَسَةِ | al-madrasati | ✗ the school`, "المَحْكَمَةِ", "A judge (قَاضٍ) works in the court.", {
              stem: "يَعْمَلُ إِبْرَاهِيمُ قَاضِيًا فِي ___.",
              result: n("يَعْمَلُ إِبْرَاهِيمُ قَاضِيًا فِي المَحْكَمَةِ.", "yaʿmalu ibrāhīmu qāḍiyan fī l-maḥkamah.", "Ibrahim works as a judge in the court."),
            }),
            q("place-train", "Where does a train driver work?", `
              السُّوقِ | as-sūqi | ✗ the market
              مَحَطَّةِ القِطَارِ | maḥaṭṭati l-qiṭār | the train station
              المَحْكَمَةِ | al-maḥkamati | ✗ the court`, "مَحَطَّةِ القِطَارِ", "سَائِقُ قِطَارٍ is a train driver, and مَحَطَّةُ القِطَارِ is the train station.", {
              stem: "يَعْمَلُ زَيْدٌ سَائِقَ قِطَارٍ فِي ___.",
              result: n("يَعْمَلُ زَيْدٌ سَائِقَ قِطَارٍ فِي مَحَطَّةِ القِطَارِ.", "yaʿmalu zaydun sāʾiqa qiṭārin fī maḥaṭṭati l-qiṭār.", "Zayd works as a train driver at the train station."),
            }),
            q("job-ending", "Which ending does the job take?", `
              مُهَنْدِسُ | muhandisu | ✗ this needs a fatḥah after يَعْمَلُ
              مُهَنْدِسًا | muhandisan | ✗ no tanwīn before another noun
              مُهَنْدِسَ | muhandisa | (as) an engineer (of)`, "مُهَنْدِسَ", "After يَعْمَلُ the job takes fatḥah, and the first word of “… of …” has no tanwīn.", {
              stem: "يَعْمَلُ خَالِدٌ ___ سَيَّارَاتٍ.",
              result: n("يَعْمَلُ خَالِدٌ مُهَنْدِسَ سَيَّارَاتٍ.", "yaʿmalu khālidun muhandisa sayyārāt.", "Khalid works as a car engineer."),
            }),
          ],
        },
      ],
    },
    {
      id: "what-do-you-want-to-be",
      label: "What do you want to be?",
      part: 2,
      title: "Dialogue: what do you want to be?",
      heading: n("مَاذَا تُرِيدُ أَنْ تَكُونَ؟", "mādhā turīdu an takūn?", "what do you want to be?"),
      intro: "A teacher asks each student what they want to be, and why. Tap any word for its meaning, then answer the questions.",
      blocks: [
        { kind: "reading", id: "careers-reading", slug: "what-do-you-want-to-be" },
        {
          kind: "table",
          id: "want-to-be",
          title: "I want to be …",
          columns: ["Who", "want to be"],
          rowHeader: true,
          rows: rows(`
            I || أُرِيدُ أَنْ أَكُونَ | urīdu an akūna | I want to be
            You (to a man) || تُرِيدُ أَنْ تَكُونَ | turīdu an takūna | you want to be (m.)
            You (to a woman) || تُرِيدِينَ أَنْ تَكُونِي | turīdīna an takūnī | you want to be (f.)
            He || يُرِيدُ أَنْ يَكُونَ | yurīdu an yakūna | he wants to be
            She || تُرِيدُ أَنْ تَكُونَ | turīdu an takūna | she wants to be`),
        },
        {
          kind: "bullets",
          id: "want-to-be-notes",
          items: [
            "After أَنْ (to) the present verb ends in fatḥah: يَكُونُ becomes أَنْ يَكُونَ. For “you” to a woman the ن drops: تَكُونِينَ becomes أَنْ تَكُونِي.",
            "What you want to be takes fatḥatayn, like the job after يَعْمَلُ: أُرِيدُ أَنْ أَكُونَ مُعَلِّمًا.",
            "لِمَاذَا؟ (why?) is answered with لِأَنَّ (because), then a noun with fatḥah: لِأَنَّ المُعَلِّمَ يُعَلِّمُ.",
            "لِـ before a verb means “in order to”, and the verb takes fatḥah: مَاذَا تَفْعَلُ لِتَكُونَ طَبِيبًا؟",
          ],
        },
        {
          kind: "practice",
          id: "careers-practice",
          title: "Match the two halves",
          questions: [
            q("match-doctor", "What does the doctor do?", `
              يَنْشُرُ الحَقَائِقَ | yanshuru l-ḥaqāʾiq | ✗ this is the journalist
              يُعَالِجُ المَرْضَى | yuʿāliju l-marḍā | he treats the sick
              يُدَافِعُ عَنِ الحَقِّ | yudāfiʿu ʿani l-ḥaqq | ✗ this is the lawyer`, "يُعَالِجُ المَرْضَى", "يُعَالِجُ is “he treats”, and المَرْضَى is the plural of مَرِيض (sick, a patient).", {
              stem: "الطَّبِيبُ ___.",
              result: n("الطَّبِيبُ يُعَالِجُ المَرْضَى.", "aṭ-ṭabību yuʿāliju l-marḍā.", "The doctor treats the sick."),
            }),
            q("match-journalist", "What does the journalist do?", `
              يَنْشُرُ الحَقَائِقَ | yanshuru l-ḥaqāʾiq | he publishes the facts
              يُعَالِجُ المَرْضَى | yuʿāliju l-marḍā | ✗ this is the doctor
              يُعَلِّمُ القِرَاءَةَ وَالكِتَابَةَ | yuʿallimu l-qirāʾata wal-kitābah | ✗ this is the teacher`, "يَنْشُرُ الحَقَائِقَ", "نَشَرَ is to spread out, so also to publish. الحَقَائِق is the plural of حَقِيقَة (a fact).", {
              stem: "الصَّحَفِيُّ ___.",
              result: n("الصَّحَفِيُّ يَنْشُرُ الحَقَائِقَ.", "aṣ-ṣaḥafiyyu yanshuru l-ḥaqāʾiq.", "The journalist publishes the facts."),
            }),
            q("match-lawyer", "What does the lawyer do?", `
              يُعَلِّمُ القِرَاءَةَ وَالكِتَابَةَ | yuʿallimu l-qirāʾata wal-kitābah | ✗ this is the teacher
              يَنْشُرُ الحَقَائِقَ | yanshuru l-ḥaqāʾiq | ✗ this is the journalist
              يُدَافِعُ عَنِ الحَقِّ | yudāfiʿu ʿani l-ḥaqq | he defends what is right`, "يُدَافِعُ عَنِ الحَقِّ", "دَافَعَ takes عَنْ: he defends (stands up for) what is right.", {
              stem: "المُحَامِي ___.",
              result: n("المُحَامِي يُدَافِعُ عَنِ الحَقِّ.", "al-muḥāmī yudāfiʿu ʿani l-ḥaqq.", "The lawyer defends what is right."),
            }),
            q("ask-her", "Ask Fatimah what she wants to be.", `
              مَاذَا تُرِيدُ أَنْ تَكُونَ؟ | mādhā turīdu an takūn? | ✗ this asks a man
              مَاذَا تُرِيدِينَ أَنْ تَكُونِي؟ | mādhā turīdīna an takūnī? | What do you want to be? (to a woman)
              مَاذَا تُرِيدِينَ أَنْ تَكُونِينَ؟ | mādhā turīdīna an takūnīn? | ✗ the ن drops after أَنْ`, "مَاذَا تُرِيدِينَ أَنْ تَكُونِي؟", "To a woman: تُرِيدِينَ, and after أَنْ the ن of تَكُونِينَ drops."),
            q("i-want-lawyer", "Say you want to be a lawyer.", `
              مُحَامٍ | muḥāmin | ✗ this needs fatḥatayn after أَكُونَ
              مُحَامِيًا | muḥāmiyan | a lawyer
              المُحَامِي | al-muḥāmī | ✗ this is “the lawyer”`, "مُحَامِيًا", "After أَكُونَ the job takes fatḥatayn, and the hidden ي comes back, without a shaddah.", {
              stem: "أُرِيدُ أَنْ أَكُونَ ___.",
              result: n("أُرِيدُ أَنْ أَكُونَ مُحَامِيًا.", "urīdu an akūna muḥāmiyan.", "I want to be a lawyer."),
            }),
          ],
        },
        {
          kind: "examples",
          id: "dialogue-words",
          title: "Other words in this part",
          items: items(`
            حَقِيقَة / حَقَائِق | ḥaqīqah / ḥaqāʾiq | fact, truth / facts
            حَقّ / حُقُوق | ḥaqq / ḥuqūq | right, truth / rights
            مَرِيض / مَرْضَى | marīḍ / marḍā | sick, a patient / the sick, patients
            حِوَار / حِوَارَات | ḥiwār / ḥiwārāt | dialogue / dialogues
            لِمَاذَا | li-mādhā | why
            لِأَنَّ | li-anna | because
            خَيْط / خُيُوط | khayṭ / khuyūṭ | thread / threads`),
        },
      ],
    },
    {
      id: "schools-and-colleges",
      label: "Schools and colleges",
      part: 3,
      title: "Schools and colleges",
      heading: n("أَيْنَ تَدْرُسُ؟", "ayna tadrus?", "where do you study?"),
      intro: "The stages of school in order, then the college you study at for each job.",
      blocks: [
        {
          kind: "table",
          id: "school-stages",
          columns: ["Place", "Who goes there"],
          rows: rows(`
            رَوْضَةُ الأَطْفَالِ | rawḍatu l-aṭfāl | kindergarten || طِفْلٌ فِي رَوْضَةِ الأَطْفَالِ | ṭiflun fī rawḍati l-aṭfāl | a child in kindergarten
            المَدْرَسَةُ الاِبْتِدَائِيَّةُ | al-madrasatu l-ibtidāʾiyyah | primary school || تِلْمِيذٌ فِي المَدْرَسَةِ الاِبْتِدَائِيَّةِ | tilmīdhun fī l-madrasati l-ibtidāʾiyyah | a pupil at primary school
            المَدْرَسَةُ الإِعْدَادِيَّةُ | al-madrasatu l-iʿdādiyyah | middle school || طَالِبٌ فِي المَدْرَسَةِ الإِعْدَادِيَّةِ | ṭālibun fī l-madrasati l-iʿdādiyyah | a student at middle school
            المَدْرَسَةُ الثَّانَوِيَّةُ | al-madrasatu th-thānawiyyah | secondary school || طَالِبٌ فِي المَدْرَسَةِ الثَّانَوِيَّةِ | ṭālibun fī l-madrasati th-thānawiyyah | a student at secondary school
            الجَامِعَةُ | al-jāmiʿah | the university || أُسْتَاذُ الجَامِعَةِ | ustādhu l-jāmiʿah | the university professor`),
        },
        {
          kind: "table",
          id: "colleges",
          title: "Which college for which job?",
          layout: "table",
          columns: ["College", "To become"],
          rows: rows(`
            كُلِّيَّةُ الطِّبِّ | kulliyyatu ṭ-ṭibb | college of medicine || طَبِيبًا | ṭabīban | a doctor
            كُلِّيَّةُ التَّمْرِيضِ | kulliyyatu t-tamrīḍ | college of nursing || مُمَرِّضًا | mumarriḍan | a nurse
            كُلِّيَّةُ الصَّيْدَلَةِ | kulliyyatu ṣ-ṣaydalah | college of pharmacy || صَيْدَلِيًّا | ṣaydaliyyan | a pharmacist
            كُلِّيَّةُ الهَنْدَسَةِ | kulliyyatu l-handasah | college of engineering || مُهَنْدِسًا | muhandisan | an engineer
            كُلِّيَّةُ التِّجَارَةِ | kulliyyatu t-tijārah | college of commerce || مُحَاسِبًا | muḥāsiban | an accountant
            كُلِّيَّةُ التَّرْبِيَةِ | kulliyyatu t-tarbiyah | college of education || مُعَلِّمًا | muʿalliman | a teacher
            كُلِّيَّةُ اللُّغَاتِ | kulliyyatu l-lughāt | college of languages || مُتَرْجِمًا | mutarjiman | a translator
            كُلِّيَّةُ الإِعْلَامِ | kulliyyatu l-iʿlām | college of media || صَحَفِيًّا | ṣaḥafiyyan | a journalist
            كُلِّيَّةُ العُلُومِ السِّيَاسِيَّةِ | kulliyyatu l-ʿulūmi s-siyāsiyyah | college of political science || دِبْلُومَاسِيًّا | diblūmāsiyyan | a diplomat
            كُلِّيَّةُ الحَاسِبَاتِ وَالمَعْلُومَاتِ | kulliyyatu l-ḥāsibāti wal-maʿlūmāt | college of computing and information || مُبَرْمِجًا | mubarmijan | a programmer
            كُلِّيَّةُ الشَّرِيعَةِ | kulliyyatu sh-sharīʿah | college of Islamic law || عَالِمًا | ʿāliman | a scholar`),
        },
        {
          kind: "examples",
          id: "college-sentences",
          title: "Questions and answers",
          items: items(`
            مَاذَا تَفْعَلُ لِتَكُونَ طَبِيبًا؟ | mādhā tafʿalu li-takūna ṭabīban? | What do you do to become a doctor?
            أَدْرُسُ فِي كُلِّيَّةِ الطِّبِّ. | adrusu fī kulliyyati ṭ-ṭibb. | I study at the college of medicine.
            أَنَا طَالِبٌ فِي كُلِّيَّةِ اللُّغَةِ العَرَبِيَّةِ. | anā ṭālibun fī kulliyyati l-lughati l-ʿarabiyyah. | I am a student at the college of Arabic.
            أَيْنَ يَدْرُسُ أَحْمَدُ؟ | ayna yadrusu aḥmad? | Where does Ahmad study?
            أَحْمَدُ طَالِبٌ فِي كُلِّيَّةِ التِّجَارَةِ. | aḥmadu ṭālibun fī kulliyyati t-tijārah. | Ahmad is a student at the college of commerce.
            عُمَرُ طِفْلٌ فِي رَوْضَةِ الأَطْفَالِ. | ʿumaru ṭiflun fī rawḍati l-aṭfāl. | ʿUmar is a child in kindergarten.`),
        },
        {
          kind: "examples",
          id: "college-words",
          title: "Other words in this part",
          items: items(`
            كُلِّيَّة / كُلِّيَّات | kulliyyah / kulliyyāt | college, faculty / colleges
            الطِّبّ | aṭ-ṭibb | medicine
            التَّمْرِيض | at-tamrīḍ | nursing
            الصَّيْدَلَة | aṣ-ṣaydalah | pharmacy
            الهَنْدَسَة | al-handasah | engineering
            التِّجَارَة | at-tijārah | trade, commerce
            التَّرْبِيَة | at-tarbiyah | education, upbringing
            الإِعْلَام | al-iʿlām | media
            الشَّرِيعَة | ash-sharīʿah | Islamic law
            بَرْنَامَج / بَرَامِج | barnāmaj / barāmij | programme / programmes`),
        },
      ],
    },
    {
      id: "subjects",
      label: "School subjects",
      part: 3,
      title: "School subjects",
      heading: n("مَاذَا تَتَعَلَّمُ؟", "mādhā tataʿallam?", "what do you learn?"),
      intro: "Subjects usually take ال in Arabic. Say what a lesson is about with عَنْ.",
      blocks: [
        {
          kind: "table",
          id: "subject-words",
          columns: ["Subject", "In a sentence"],
          rows: rows(`
            القِرَاءَة | al-qirāʾah | reading || يُعَلِّمُ المُعَلِّمُ القِرَاءَةَ. | yuʿallimu l-muʿallimu l-qirāʾah. | The teacher teaches reading.
            الكِتَابَة | al-kitābah | writing || تَتَعَلَّمُ الأُخْتُ الكِتَابَةَ. | tataʿallamu l-ukhtu l-kitābah. | The sister learns writing.
            الحِسَاب | al-ḥisāb | arithmetic || الآنَ دَرْسُ الحِسَابِ. | al-āna darsu l-ḥisāb. | Now it is the arithmetic lesson.
            التَّارِيخ | at-tārīkh | history || دَرْسُ التَّارِيخِ عَنِ النَّبِيِّ مُحَمَّدٍ ﷺ. | darsu t-tārīkhi ʿani n-nabiyyi muḥammad ﷺ. | The history lesson is about the Prophet Muḥammad ﷺ.
            الجُغْرَافِيَا | al-jughrāfiyā | geography || دَرْسُ الجُغْرَافِيَا عَنْ مِصْرَ وَالسُّعُودِيَّةِ. | darsu l-jughrāfiyā ʿan miṣra was-suʿūdiyyah. | The geography lesson is about Egypt and Saudi Arabia.
            الأَدَب | al-adab | literature || دَرْسُ الأَدَبِ عَنْ خُطَبِ أَبِي بَكْرٍ. | darsu l-adabi ʿan khuṭabi abī bakr. | The literature lesson is about Abū Bakr’s sermons.
            اللُّغَةُ العَرَبِيَّةُ | al-lughatu l-ʿarabiyyah | the Arabic language || أَتَعَلَّمُ اللُّغَةَ العَرَبِيَّةَ. | ataʿallamu l-lughata l-ʿarabiyyah. | I am learning Arabic.
            اللُّغَةُ الإِنْجِلِيزِيَّةُ | al-lughatu l-injilīziyyah | the English language || أَتَعَلَّمُ اللُّغَةَ الإِنْجِلِيزِيَّةَ. | ataʿallamu l-lughata l-injilīziyyah. | I am learning English.
            الثَّقَافَةُ الإِسْلَامِيَّةُ | ath-thaqāfatu l-islāmiyyah | Islamic culture || أَتَعَلَّمُ الثَّقَافَةَ الإِسْلَامِيَّةَ. | ataʿallamu th-thaqāfata l-islāmiyyah. | I am learning Islamic culture.`),
        },
        {
          kind: "examples",
          id: "subject-questions",
          title: "Ask about a lesson",
          items: items(`
            مَتَى دَرْسُ الحِسَابِ؟ | matā darsu l-ḥisāb? | When is the arithmetic lesson?
            عَمَّنْ دَرْسُ التَّارِيخِ؟ | ʿamman darsu t-tārīkh? | Who is the history lesson about?
            عَنْ مَاذَا دَرْسُ الجُغْرَافِيَا؟ | ʿan mādhā darsu l-jughrāfiyā? | What is the geography lesson about?`),
        },
        {
          kind: "examples",
          id: "culture-sentences",
          title: "Two people, two cultures",
          items: items(`
            مُعَاذٌ ثَقَافَتُهُ عَرَبِيَّةٌ، يَأْكُلُ وَيَلْبَسُ وَيَتَكَلَّمُ كَالعَرَبِ. | muʿādhun thaqāfatuhu ʿarabiyyah, yaʾkulu wa-yalbasu wa-yatakallamu kal-ʿarab. | Muʿadh’s culture is Arab: he eats, dresses and speaks like the Arabs.
            مَايْكُل ثَقَافَتُهُ أَمْرِيكِيَّةٌ، يَأْكُلُ وَيَلْبَسُ وَيَتَكَلَّمُ كَالأَمْرِيكَانِ. | māykul thaqāfatuhu amrīkiyyah, yaʾkulu wa-yalbasu wa-yatakallamu kal-amrīkān. | Michael’s culture is American: he eats, dresses and speaks like the Americans.`),
        },
        {
          kind: "examples",
          id: "subject-extra-words",
          title: "Other words in this part",
          items: items(`
            أَدَب / آدَاب | adab / ādāb | literature; good manners / manners
            لُغَة / لُغَات | lughah / lughāt | language / languages
            ثَقَافَة / ثَقَافَات | thaqāfah / thaqāfāt | culture / cultures
            تَارِيخ / تَوَارِيخ | tārīkh / tawārīkh | history; date / dates
            خُطْبَة / خُطَب | khuṭbah / khuṭab | sermon, speech / sermons
            نَبِيّ / أَنْبِيَاء | nabiyy / anbiyāʾ | prophet / prophets`),
        },
        {
          kind: "bullets",
          id: "subject-notes",
          items: [
            "أَدَب has two meanings: literature (the أَدَب of language) and good manners (the أَدَب of the self).",
            "عَمَّنْ is عَنْ and مَنْ joined together, just as مِمَّنْ is مِنْ and مَنْ.",
            "يَلْبَسُ, with fatḥah on the ب, is “he wears”. يَلْبِسُ, with kasrah, is a different verb: “he mixes up, confuses”.",
          ],
        },
        {
          kind: "practice",
          id: "study-practice",
          title: "Put it right",
          questions: [
            q("study-secondary", "Which word goes with الثَّانَوِيَّةِ?", `
              الجَامِعَةِ | al-jāmiʿati | ✗ a university is not “secondary”
              المَدْرَسَةِ | al-madrasati | the school
              الكُلِّيَّةِ | al-kulliyyati | ✗ a college is not “secondary”`, "المَدْرَسَةِ", "المَدْرَسَةُ الثَّانَوِيَّةُ is secondary school.", {
              stem: "أَدْرُسُ فِي ___ الثَّانَوِيَّةِ.",
              result: n("أَدْرُسُ فِي المَدْرَسَةِ الثَّانَوِيَّةِ.", "adrusu fī l-madrasati th-thānawiyyah.", "I study at secondary school."),
            }),
            q("study-commerce", "Where do you study to become an accountant?", `
              كُلِّيَّةِ التِّجَارَةِ | kulliyyati t-tijārah | the college of commerce
              كُلِّيَّةِ الطِّبِّ | kulliyyati ṭ-ṭibb | ✗ the college of medicine
              كُلِّيَّةِ الإِعْلَامِ | kulliyyati l-iʿlām | ✗ the college of media`, "كُلِّيَّةِ التِّجَارَةِ", "التِّجَارَة is trade or commerce; an accountant is مُحَاسِب.", {
              stem: "أَدْرُسُ فِي ___.",
              result: n("أَدْرُسُ فِي كُلِّيَّةِ التِّجَارَةِ.", "adrusu fī kulliyyati t-tijārah.", "I study at the college of commerce."),
            }),
            q("study-order", "Put the words in order: التَّارِيخِ، عَنِ، دَرْسُ، النَّبِيِّ", `
              عَنِ النَّبِيِّ التَّارِيخِ دَرْسُ. | ʿani n-nabiyyi t-tārīkhi darsu. | ✗ دَرْسُ must come right before التَّارِيخِ
              دَرْسُ التَّارِيخِ عَنِ النَّبِيِّ. | darsu t-tārīkhi ʿani n-nabiyy. | The history lesson is about the Prophet.
              دَرْسُ عَنِ التَّارِيخِ النَّبِيِّ. | darsu ʿani t-tārīkhi n-nabiyy. | ✗ the words are mixed up`, "دَرْسُ التَّارِيخِ عَنِ النَّبِيِّ.", "دَرْسُ التَّارِيخِ is “the lesson of history”; عَنِ says what it is about."),
          ],
        },
      ],
    },
    {
      id: "verbs",
      label: "The verbs",
      part: 3,
      title: "The verbs of this topic",
      heading: n("الأَفْعَالُ", "al-afʿāl", "the verbs"),
      intro: "Each verb as he did, he does, do!, and the name of the action. The most useful ones have their own page in Verb families, with sentences.",
      blocks: [
        {
          kind: "table",
          id: "topic-verbs",
          layout: "table",
          columns: ["Past", "Present", "Command", "Verbal noun", "Meaning"],
          rows: rows(`
            عَمِلَ | ʿamila | he worked || يَعْمَلُ | yaʿmalu | he works || اِعْمَلْ | iʿmal | work! || عَمَل | ʿamal | work || to work, do
            دَرَسَ | darasa | he studied || يَدْرُسُ | yadrusu | he studies || اُدْرُسْ | udrus | study! || دِرَاسَة | dirāsah | studying, study || to study
            تَعَلَّمَ | taʿallama | he learnt || يَتَعَلَّمُ | yataʿallamu | he learns || تَعَلَّمْ | taʿallam | learn! || تَعَلُّم | taʿallum | learning || to learn
            عَلَّمَ | ʿallama | he taught || يُعَلِّمُ | yuʿallimu | he teaches || عَلِّمْ | ʿallim | teach! || تَعْلِيم | taʿlīm | teaching || to teach
            حَفِظَ | ḥafiẓa | he memorised || يَحْفَظُ | yaḥfaẓu | he memorises || اِحْفَظْ | iḥfaẓ | memorise! || حِفْظ | ḥifẓ | memorising, protecting || to memorise, protect
            أَرَادَ | arāda | he wanted || يُرِيدُ | yurīdu | he wants || أَرِدْ | arid | want! || إِرَادَة | irādah | wanting, will || to want
            كَانَ | kāna | he was || يَكُونُ | yakūnu | he is, will be || كُنْ | kun | be! || كَوْن | kawn | being || to be
            عَالَجَ | ʿālaja | he treated || يُعَالِجُ | yuʿāliju | he treats || عَالِجْ | ʿālij | treat! || عِلَاج | ʿilāj | treatment || to treat (a patient)
            دَافَعَ | dāfaʿa | he defended || يُدَافِعُ | yudāfiʿu | he defends || دَافِعْ | dāfiʿ | defend! || دِفَاع | difāʿ | defence || to defend (with عَنْ)
            نَشَرَ | nashara | he published || يَنْشُرُ | yanshuru | he publishes || اُنْشُرْ | unshur | publish! || نَشْر | nashr | publishing || to publish, spread
            طَلَبَ | ṭalaba | he asked for || يَطْلُبُ | yaṭlubu | he asks for || اُطْلُبْ | uṭlub | ask for! || طَلَب | ṭalab | request || to ask for, seek
            خَاطَ | khāṭa | he sewed || يَخِيطُ | yakhīṭu | he sews || خِطْ | khiṭ | sew! || خِيَاطَة | khiyāṭah | sewing || to sew
            تَكَلَّمَ | takallama | he spoke || يَتَكَلَّمُ | yatakallamu | he speaks || تَكَلَّمْ | takallam | speak! || تَكَلُّم | takallum | speaking || to speak
            أَكَلَ | akala | he ate || يَأْكُلُ | yaʾkulu | he eats || كُلْ | kul | eat! || أَكْل | akl | eating || to eat
            اِسْتَمَعَ | istamaʿa | he listened || يَسْتَمِعُ | yastamiʿu | he listens || اِسْتَمِعْ | istamiʿ | listen! || اِسْتِمَاع | istimāʿ | listening || to listen (with إِلَى)
            وَصَلَ | waṣala | he connected || يَصِلُ | yaṣilu | he connects || صِلْ | ṣil | connect! match! || وَصْل | waṣl | connecting || to connect, match
            كَوَّنَ | kawwana | he formed || يُكَوِّنُ | yukawwinu | he forms || كَوِّنْ | kawwin | form! || تَكْوِين | takwīn | forming || to form, make up`),
        },
        {
          kind: "examples",
          id: "hifz-sentences",
          title: "The three meanings of حَفِظَ",
          items: items(`
            حَفِظَ الإِمَامُ الشَّافِعِيُّ القُرْآنَ وَعُمْرُهُ سَبْعُ سَنَوَاتٍ. | ḥafiẓa l-imāmu sh-shāfiʿiyyu l-qurʾāna wa-ʿumruhu sabʿu sanawāt. | Imam ash-Shāfiʿī memorised the Qur’an when he was seven years old. (memorise)
            يَحْفَظُ القُرْآنُ اللُّغَةَ العَرَبِيَّةَ. | yaḥfaẓu l-qurʾānu l-lughata l-ʿarabiyyah. | The Qur’an preserves the Arabic language. (preserve)
            يَا أَخِي، اِذْهَبْ فِي حِفْظِ اللهِ. | yā akhī, idhhab fī ḥifẓi llāh. | My brother, go in Allah’s protection. (protect)`),
        },
        {
          kind: "bullets",
          id: "verb-notes",
          items: [
            "عَلَّمَ is to teach someone else; تَعَلَّمَ is to learn yourself. The hadith in the dialogue uses both: تَعَلَّمَ القُرْآنَ وَعَلَّمَهُ.",
            "عَمِلَ gives عَامِل (a worker), plural عُمَّال. حَفِظَ gives حَافِظ (one who has memorised; a guardian), plural حُفَّاظ.",
            "From past to present, the vowel on the middle letter can change: عَمِلَ, يَعْمَلُ. That is a question of الصَّرْف (word forms). The ending of the last letter is a question of النَّحْو (grammar in the sentence).",
            "كَانَ and خَاطَ have a weak middle letter, so the command is short: كُنْ، خِطْ.",
          ],
        },
        {
          kind: "examples",
          id: "verb-extra-words",
          title: "Other words in this part",
          items: items(`
            حَافِظ / حُفَّاظ | ḥāfiẓ / ḥuffāẓ | one who has memorised; guardian / memorisers
            الصَّرْف | aṣ-ṣarf | morphology, word forms
            النَّحْو | an-naḥw | grammar, sentence structure`),
        },
      ],
    },
    {
      id: "hands-or-strength",
      label: "Hands or strength?",
      part: 3,
      title: "Two words that look the same: أَيْدٍ",
      intro: "From Lesson 24: why knowing a word’s root matters when you read the Qur’an.",
      blocks: [
        {
          kind: "table",
          id: "aydin-table",
          columns: ["Word", "Where it comes from"],
          rows: rows(`
            أَيْدٍ | aydin | hands || The plural of يَد (hand)
            أَيْد | ayd | strength || The verbal noun of آدَ، يَئِيدُ (to be strong)`),
        },
        {
          kind: "quran",
          id: "aydin-quran",
          items: [
            {
              surah: 51,
              ayah: 47,
              surahName: "Adh-Dhariyat",
              text: "وَٱلسَّمَآءَ بَنَيۡنَٰهَا [بِأَيۡيْدٖ] …",
              english: "And the heaven, We built it with strength …",
              focus: n("بِأَيْدٍ", "bi-aydin", "with strength"),
              note: "Tafsīr al-Jalālayn, shown in class, explains the word here as بِقُوَّةٍ (with strength), from آدَ. The teacher also noted Ibn ʿAbbās for this meaning.",
            },
          ],
        },
        {
          kind: "examples",
          id: "aydin-words",
          title: "Other words in this part",
          items: items(`
            يَد / أَيْدٍ | yad / aydin | hand / hands
            قُوَّة | quwwah | strength, power
            آيَة / آيَات | āyah / āyāt | verse, sign / verses, signs
            صِفَة / صِفَات | ṣifah / ṣifāt | attribute / attributes
            تَأْوِيل | taʾwīl | interpretation`),
        },
      ],
    },
    {
      id: "self-test",
      label: "Self-test",
      part: 3,
      title: "Self-test",
      blocks: [
        {
          kind: "quiz",
          id: "self-test-quiz",
          items: [
            { id: "fj-want", question: "Say “I want to be a teacher”.", answer: n("أُرِيدُ أَنْ أَكُونَ مُعَلِّمًا.", "urīdu an akūna muʿalliman.", "I want to be a teacher.") },
            { id: "fj-why", question: "Why? “Because the teacher teaches the students.”", answer: n("لِأَنَّ المُعَلِّمَ يُعَلِّمُ الطُّلَّابَ.", "li-anna l-muʿallima yuʿallimu ṭ-ṭullāb.", "Because the teacher teaches the students."), note: "المُعَلِّمَ has fatḥah because of لِأَنَّ." },
            { id: "fj-mother", question: "Say “The mother works as a doctor in the hospital”.", answer: n("تَعْمَلُ الأُمُّ طَبِيبَةً فِي المُسْتَشْفَى.", "taʿmalu l-ummu ṭabībatan fī l-mustashfā.", "The mother works as a doctor in the hospital.") },
            { id: "fj-plurals", question: "Give the plurals of أَب، أُمّ، أَخ، أُخْت.", answer: n("آبَاء، أُمَّهَات، إِخْوَة، أَخَوَات", "ābāʾ, ummahāt, ikhwah, akhawāt", "fathers, mothers, brothers, sisters") },
            { id: "fj-judges", question: "Give the plurals of قَاضٍ، تَاجِر، عَالِم.", answer: n("قُضَاة، تُجَّار، عُلَمَاء", "quḍāh, tujjār, ʿulamāʾ", "judges, merchants, scholars") },
            { id: "fj-teach-learn", question: "What is the difference between عَلَّمَ and تَعَلَّمَ?", answer: "عَلَّمَ is to teach; تَعَلَّمَ is to learn." },
          ],
        },
      ],
    },
  ],
  sentenceWords: items(`
    كَبِيرٌ | kabīr | big, older
    كَبِيرَةٌ | kabīrah | big, older (f.)
    الكَبِيرُ | al-kabīru | the big, the older
    الكَبِيرَةُ | al-kabīratu | the big, the older (f.)
    صَغِيرٌ | ṣaghīr | small, younger
    صَغِيرَةٌ | ṣaghīrah | small, younger (f.)
    الصَّغِيرَةُ | aṣ-ṣaghīratu | the small, the younger (f.)
    الأَخُ | al-akhu | the brother
    الأُخْتُ | al-ukhtu | the sister
    الأُمُّ | al-ummu | the mother
    وَأُمٌّ | wa-ummun | and a mother
    وَأَخٌ | wa-akhun | and a brother
    وَأُخْتٌ | wa-ukhtun | and a sister
    مَا | mā | what
    مَنْ | man | who
    وَمَنْ | wa-man | and who
    عَبْدُ | ʿabdu | servant (of)
    اللهِ | allāhi | Allah
    أَبُو | abū | father (of)
    أَبِي | abī | my father; father (of)
    أَخُو | akhū | brother (of)
    أَخِي | akhī | my brother; brother (of)
    أُمِّي | ummī | my mother
    أُخْتِي | ukhtī | my sister
    أُخْتُكَ | ukhtuka | your sister
    أُسْرَتِي | usratī | my family
    النَّبِيِّ | an-nabiyyi | the Prophet
    مُحَمَّدٍ | muḥammadin | Muḥammad (a name)
    آمِنَةُ | āminatu | Āminah (a name)
    حَمْزَةُ | ḥamzatu | Ḥamzah (a name)
    العَبَّاسِ | al-ʿabbāsi | al-ʿAbbās (a name)
    خَالِدٍ | khālidin | Khalid (a name)
    زَيْدٌ | zaydun | Zayd (a name)
    فَاطِمَةُ | fāṭimatu | Fatimah (a name)
    أَحْمَدُ | aḥmadu | Ahmad (a name)
    إِبْرَاهِيمُ | ibrāhīmu | Ibrahim (a name)
    مُعَاذٌ | muʿādhun | Muʿadh (a name)
    مَايْكُل | māykul | Michael (a name)
    بَكْرٍ | bakrin | Bakr (a name)
    اِسْمِي | ismī | my name
    تَتَكَوَّنُ | tatakawwanu | it is made up (of), consists (of)
    سِتَّةِ | sittati | six
    فِي | fī | in, at
    إِلَى | ilā | to
    يَا | yā | O (calling someone)
    البَنْكِ | al-banki | the bank
    الإِسْلَامِيِّ | al-islāmiyyi | Islamic (after a masculine word)
    الإِسْلَامِيَّةُ | al-islāmiyyatu | Islamic (after a feminine word)
    تَعْمَلُ | taʿmalu | she works
    رَبَّةَ | rabbata | lady, mistress (of a house)
    رَبَّاتُ | rabbātu | ladies, mistresses (of houses)
    بَيْتٍ | baytin | a house
    بُيُوتٍ | buyūtin | houses
    مَنْزِلٍ | manzilin | a home, house
    مَنَازِلَ | manāzila | homes, houses
    تَاجِرًا | tājiran | (as) a merchant
    قَاضِيًا | qāḍiyan | (as) a judge
    القَاضِي | al-qāḍī | the judge
    أَنَا | anā | I
    الإِعْدَادِيَّةِ | al-iʿdādiyyati | middle, preparatory (school)
    الاِبْتِدَائِيَّةُ | al-ibtidāʾiyyatu | primary (school)
    الثَّانَوِيَّةُ | ath-thānawiyyatu | secondary (school)
    عُمْرُهَا | ʿumruhā | her age
    وَعُمْرُهُ | wa-ʿumruhu | and his age (when he was)
    سَنَتَانِ | sanatāni | two years
    سَبْعُ | sabʿu | seven (with a feminine noun)
    تَذْهَبُ | tadhhabu | she goes
    اِذْهَبْ | idhhab | go!
    رَوْضَةِ | rawḍati | garden (of); kindergarten
    الأَطْفَالِ | al-aṭfāli | the children
    هَذَا | hādhā | this (m.)
    هَذِهِ | hādhihi | this (f.)
    نَظَافَةٍ | naẓāfatin | cleanliness, cleaning
    النَّظَافَةِ | an-naẓāfati | cleanliness, cleaning
    سَائِقُو | sāʾiqū | drivers (of)
    مُهَنْدِسُو | muhandisū | engineers (of)
    طَبِيبَات | ṭabībāt | doctors (f.)
    أَعْمَال | aʿmāl | works, deeds
    أَيْنَ | ayna | where
    الطَّبِيبُ | aṭ-ṭabību | the doctor
    المُدَرِّسُ | al-mudarrisu | the teacher
    المُعَلِّمُ | al-muʿallimu | the teacher
    الطُّلَّابَ | aṭ-ṭullāba | the students (as the object)
    الصَّحَفِيُّ | aṣ-ṣaḥafiyyu | the journalist
    المُحَامِي | al-muḥāmī | the lawyer
    لِتِجَارَةِ | li-tijārati | for trading (in)
    السَّيَّارَاتِ | as-sayyārāti | the cars
    الشَّوَارِعَ | ash-shawāriʿa | the streets (as the object)
    يُنَظِّفُونَ | yunaẓẓifūna | they clean
    القِطَارِ | al-qiṭāri | the train
    السُّوقِ | as-sūqi | the market
    أُرِيدُ | urīdu | I want
    تُرِيدُ | turīdu | you want (m.); she wants
    تُرِيدِينَ | turīdīna | you want (f.)
    أَكُونَ | akūna | I be, become (after أَنْ)
    تَكُونَ | takūna | you be (m.); she be (after أَنْ)
    تَكُونِي | takūnī | you be, become (f., after أَنْ)
    تَكُونِينَ | takūnīna | you are, will be (f.)
    لِتَكُونَ | li-takūna | in order for you to be, to become
    المَرْضَى | al-marḍā | the sick, the patients
    الحَقَائِقَ | al-ḥaqāʾiqa | the facts (as the object)
    الحَقِّ | al-ḥaqqi | what is right, the truth
    عَنِ | ʿani | about; (defends) for
    تَدْرُسُ | tadrusu | you study (m.); she studies
    أَدْرُسُ | adrusu | I study
    اللُّغَاتِ | al-lughāti | the languages
    اللُّغَةِ | al-lughati | the language
    العَرَبِيَّةِ | al-ʿarabiyyati | Arabic (after a feminine word)
    الإِنْجِلِيزِيَّةُ | al-injilīziyyatu | English (after a feminine word)
    العُلُومِ | al-ʿulūmi | the sciences
    السِّيَاسِيَّةِ | as-siyāsiyyati | political
    الحَاسِبَاتِ | al-ḥāsibāti | the computers, computing
    وَالمَعْلُومَاتِ | wal-maʿlūmāti | and information
    الكُلِّيَّةِ | al-kulliyyati | the college
    تَفْعَلُ | tafʿalu | you do (m.); she does
    أَتَعَلَّمُ | ataʿallamu | I learn
    تَتَعَلَّمُ | tataʿallamu | you learn (m.); she learns
    وَالكِتَابَةَ | wal-kitābata | and writing
    الثَّقَافَةُ | ath-thaqāfatu | the culture
    ثَقَافَتُهُ | thaqāfatuhu | his culture
    الآنَ | al-āna | now
    مِصْرَ | miṣra | Egypt
    وَالسُّعُودِيَّةِ | was-suʿūdiyyati | and Saudi Arabia
    مَتَى | matā | when
    مِمَّنْ | mimman | of whom, from whom
    عَمَّنْ | ʿamman | about whom
    عَرَبِيَّةٌ | ʿarabiyyatun | Arab, Arabic (f.)
    أَمْرِيكِيَّةٌ | amrīkiyyatun | American (f.)
    كَالعَرَبِ | kal-ʿarabi | like the Arabs
    كَالأَمْرِيكَانِ | kal-amrīkāni | like the Americans
    يَلْبَسُ | yalbasu | he wears, dresses
    وَيَلْبَسُ | wa-yalbasu | and he wears, dresses
    وَيَتَكَلَّمُ | wa-yatakallamu | and he speaks
    الإِمَامُ | al-imāmu | the imam
    الشَّافِعِيُّ | ash-shāfiʿiyyu | ash-Shāfiʿī (a name)
    القُرْآنَ | al-qurʾāna | the Qur’an
    وَعَلَّمَهُ | wa-ʿallamahu | and taught it
    ال | al- | the
    آدَ | āda | he was strong
    يَئِيدُ | yaʾīdu | he is strong
    بِقُوَّةٍ | bi-quwwatin | with strength
  `),
};
