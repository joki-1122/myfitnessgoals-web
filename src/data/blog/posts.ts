import { Locale } from '@/i18n/routing';
import { localePrefix } from '@/lib/locale-path';

type BlogSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

type BlogFaq = {
  question: string;
  answer: string;
};

type BlogPostContent = {
  title: string;
  description: string;
  excerpt: string;
  category: string;
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  keywords: string[];
  // Synonyms / dialect variants of the topic emitted as schema.org
  // `alternateName` on the BlogPosting JSON-LD. Helps Google associate the
  // article with related search phrasings (e.g. HR/SR spelling variants like
  // "rekompozicija tijela" ↔ "rekompozicija tela") without polluting the
  // visible copy.
  alternateNames?: string[];
  intro: string[];
  sections: BlogSection[];
  faq: BlogFaq[];
  ctaTitle: string;
  ctaDescription: string;
  ctaPrimary: string;
  ctaSecondary: string;
};

export type BlogPost = {
  id: string;
  slug: Record<Locale, string>;
  content: Record<Locale, BlogPostContent>;
};

export const blogPosts: BlogPost[] = [
  {
    id: 'japanese-walking',
    slug: {
      en: 'japanese-walking-better-than-10000-steps',
      hr: 'japansko-hodanje-bolje-od-10000-koraka',
    },
    content: {
      en: {
        title: 'Japanese Walking for Beginners: Better Than 10,000 Steps?',
        description:
          'Learn how Japanese walking works, why the 3-minute interval method went viral, and how to use it for fitness, fat loss, and consistency.',
        excerpt:
          'Japanese walking mixes brisk and easy intervals in a simple 30-minute structure that feels more manageable than traditional cardio.',
        category: 'Cardio',
        readTime: '8 min read',
        publishedAt: '2026-04-11',
        updatedAt: '2026-04-11',
        keywords: [
          'japanese walking',
          'interval walking training',
          'japanese walking workout',
          '10,000 steps',
          'walking for fat loss',
        ],
        alternateNames: [
          'interval walking training',
          'Japanese walking method',
          '3-3 walking',
          'walking workout for weight loss',
        ],
        intro: [
          'Japanese walking became a fitness buzzword because it sounds new, but the method itself is simple: alternate periods of faster walking with easier recovery walking.',
          'That mix makes it appealing to beginners who want more structure than a casual walk, but do not want the impact or intimidation of running intervals.',
        ],
        sections: [
          {
            heading: 'What Japanese walking actually is',
            paragraphs: [
              'Japanese walking is a form of interval walking. The basic version alternates three minutes of brisk walking with three minutes of easier walking and repeats that pattern for about 30 minutes.',
              'The faster segments should feel purposeful, not all-out. You are trying to raise effort enough that breathing becomes noticeably deeper while still staying in control of posture and pace.',
            ],
            bullets: [
              'Brisk segment: walk fast enough that talking in full sentences is harder.',
              'Easy segment: recover, bring breathing down, and get ready for the next push.',
              'Total session: around 30 minutes, usually four or more times per week.',
            ],
          },
          {
            heading: 'Why this trend is getting attention',
            paragraphs: [
              'The method fits what many people want right now: low-cost training, low joint stress, and a clear routine that does not require a gym. That makes it more realistic than many social-media challenges.',
              'It also gives people a sense of progression. A regular walk can feel vague, while timed intervals make it easier to stay engaged and notice improvement.',
            ],
            bullets: [
              'It is beginner-friendly and easy to repeat consistently.',
              'It feels more structured than a normal walk without becoming a hard running workout.',
              'It works outdoors, on a treadmill, or on a gentle incline.',
            ],
          },
          {
            heading: 'Is it better than 10,000 steps?',
            paragraphs: [
              'Not automatically. Ten thousand steps is a volume target, while Japanese walking is a workout structure. They answer different questions.',
              'If you are very inactive, increasing total daily movement is still a big win. But if you already walk regularly and want a more effective session without jogging, interval walking can offer more training stimulus in less time.',
            ],
            bullets: [
              'Use step count to increase overall daily movement.',
              'Use Japanese walking when you want a focused cardio session.',
              'The best option is the one you can repeat every week, not the one that sounds trendier.',
            ],
          },
          {
            heading: 'Simple beginner plan',
            paragraphs: [
              'Start with two or three sessions per week if you are sedentary. If that feels manageable, build toward four weekly sessions and keep at least one truly easy day in the week.',
              'Do not chase speed in the first session. Focus on posture, arm swing, and learning how brisk walking should feel. Consistency matters more than forcing a dramatic pace.',
            ],
            bullets: [
              'Week 1: 20 minutes total with shorter brisk segments if needed.',
              'Week 2 to 3: build toward the full 30-minute format.',
              'Progress by walking a little faster, recovering a little better, or adding one more session per week.',
            ],
          },
        ],
        faq: [
          {
            question: 'Can I do Japanese walking on a treadmill?',
            answer:
              'Yes. A treadmill works well because it makes interval timing and pace control easier, especially for beginners.',
          },
          {
            question: 'Is Japanese walking good for fat loss?',
            answer:
              'It can support fat loss because it increases activity and is easier to stay consistent with, but nutrition and total weekly movement still matter more than one workout method.',
          },
          {
            question: 'Do I need to hit 30 minutes immediately?',
            answer:
              'No. Start shorter if needed and build up. A structure you can repeat is better than one hard session that leaves you skipping the next week.',
          },
        ],
        ctaTitle: 'Turn walking into a routine you can repeat',
        ctaDescription:
          'Use MyFitnessGoals to plan sessions, log workouts, and stay consistent with simple cardio that fits real life.',
        ctaPrimary: 'Explore MyFitnessGoals',
        ctaSecondary: 'Contact the team',
      },
      hr: {
        title: 'Japansko hodanje za početnike: je li bolje od 10.000 koraka?',
        description:
          'Saznajte kako funkcionira japansko hodanje, zašto je metoda 3 minute brzo i 3 minute lagano postala viralna i kako je koristiti za kondiciju, mršavljenje i dosljednost.',
        excerpt:
          'Japansko hodanje kombinira brže i laganije intervale u jednostavnoj strukturi od 30 minuta koja je mnogima lakša od klasičnog kardija.',
        category: 'Kardio',
        readTime: '8 min čitanja',
        publishedAt: '2026-04-11',
        updatedAt: '2026-04-11',
        keywords: [
          'japansko hodanje',
          'intervalno hodanje',
          'japanska metoda hodanja',
          '10.000 koraka',
          'hodanje za mršavljenje',
        ],
        alternateNames: [
          'intervalno hodanje',
          'japanska metoda hodanja',
          'hodanje 3-3 minute',
          'hodanje za mršavljenje 30 minuta',
        ],
        intro: [
          'Japansko hodanje postalo je fitness buzzword jer zvuči novo, ali sama metoda je vrlo jednostavna: izmjenjujete brže hodanje s laganijim hodanjem za oporavak.',
          'Takva struktura posebno privlači početnike koji žele više smisla od obične šetnje, ali ne žele udarce i napor trkačkih intervala.',
        ],
        sections: [
          {
            heading: 'Što je japansko hodanje zapravo',
            paragraphs: [
              'Japansko hodanje je oblik intervalnog hodanja. Osnovna verzija izmjenjuje tri minute bržeg hoda i tri minute laganijeg hoda te taj obrazac ponavlja oko 30 minuta.',
              'Brži intervali trebaju biti odlučni, ali ne maksimalni. Cilj je podići napor toliko da osjetite dublje disanje, a da i dalje držite kontrolu nad držanjem i tempom.',
            ],
            bullets: [
              'Brži interval: hodajte dovoljno brzo da je razgovor u punim rečenicama teži.',
              'Lagani interval: smirite disanje i pripremite se za novi brži dio.',
              'Ukupno trajanje: oko 30 minuta, najčešće četiri ili više puta tjedno.',
            ],
          },
          {
            heading: 'Zašto je ovaj trend privukao pažnju',
            paragraphs: [
              'Metoda pogađa ono što mnogi trenutno traže: jeftin trening, mali stres za zglobove i jasnu rutinu bez potrebe za teretanom. Zato je realnija od mnogih trendova sa društvenih mreža.',
              'Daje i osjećaj napretka. Obična šetnja često djeluje neodređeno, dok vremenski intervali olakšavaju fokus i praćenje poboljšanja.',
            ],
            bullets: [
              'Prilagođena je početnicima i lako ju je redovito ponavljati.',
              'Strukturiranija je od obične šetnje, ali nije trkački interval.',
              'Može se raditi vani, na traci ili na blagom usponu.',
            ],
          },
          {
            heading: 'Je li bolja od 10.000 koraka?',
            paragraphs: [
              'Ne automatski. Deset tisuća koraka je cilj ukupnog kretanja, dok je japansko hodanje struktura treninga. To su dva različita pitanja.',
              'Ako ste vrlo neaktivni, povećanje ukupnog kretanja i dalje je veliki dobitak. Ali ako već hodate redovito i želite učinkovitiji trening bez trčanja, intervalno hodanje može dati više trening podražaja u manje vremena.',
            ],
            bullets: [
              'Broj koraka koristite za povećanje ukupnog dnevnog kretanja.',
              'Japansko hodanje koristite kada želite fokusirani kardio trening.',
              'Najbolja opcija je ona koju možete ponavljati svaki tjedan, ne ona koja zvuči trendovskije.',
            ],
          },
          {
            heading: 'Jednostavan plan za početnike',
            paragraphs: [
              'Ako ste sjedilački tip, krenite s dva do tri treninga tjedno. Kada vam to postane izvedivo, gradite prema četiri treninga tjedno i ostavite barem jedan zaista lagani dan.',
              'U prvom treningu nemojte loviti brzinu. Fokusirajte se na držanje, rad rukama i osjećaj bržeg hoda. Dosljednost je važnija od forsiranja dramatičnog tempa.',
            ],
            bullets: [
              '1. tjedan: 20 minuta ukupno uz kraće brže intervale ako treba.',
              '2. do 3. tjedan: gradite prema punom formatu od 30 minuta.',
              'Napredujte tako da hodate malo brže, bolje se oporavljate ili dodate još jedan trening tjedno.',
            ],
          },
        ],
        faq: [
          {
            question: 'Mogu li intervalno hodanje raditi na traci umjesto na otvorenom?',
            answer:
              'Da. Traka je dobar izbor za intervalno hodanje jer olakšava tempiranje intervala i kontrolu brzine, posebno početnicima koji tek slažu osjećaj bržeg tempa.',
          },
          {
            question: 'Je li japansko hodanje dobro za mršavljenje?',
            answer:
              'Može pomoći jer povećava aktivnost i lakše ga je raditi redovito, ali prehrana i ukupno tjedno kretanje i dalje su važniji od jedne metode treninga.',
          },
          {
            question: 'Moram li odmah hodati 30 minuta?',
            answer:
              'Ne. Krenite kraće ako treba i postupno gradite. Struktura koju možete redovito ponavljati bolja je od jednog teškog treninga nakon kojeg preskočite cijeli idući tjedan.',
          },
        ],
        ctaTitle: 'Pretvorite hodanje u rutinu koju možete zadržati',
        ctaDescription:
          'Koristite MyFitnessGoals za planiranje treninga, bilježenje aktivnosti i održavanje dosljednosti uz jednostavan kardio koji stane u stvaran život.',
        ctaPrimary: 'Istražite MyFitnessGoals',
        ctaSecondary: 'Kontaktirajte tim',
      },
    },
  },
  {
    id: 'zone-2-cardio',
    slug: {
      en: 'zone-2-cardio-heart-rate-benefits-beginner-plan',
      hr: 'zona-2-kardio-puls-prednosti-plan-za-pocetnike',
    },
    content: {
      en: {
        title: 'Zone 2 Cardio Explained: Heart Rate, Benefits, and a Beginner Plan',
        description:
          'A practical zone 2 cardio guide covering heart rate, benefits, fat loss expectations, and simple ways to start with walking, cycling, or incline treadmill sessions.',
        excerpt:
          'Zone 2 cardio is popular because it is hard enough to matter and easy enough to recover from. Here is how to use it without overcomplicating the science.',
        category: 'Cardio',
        readTime: '8 min read',
        publishedAt: '2026-04-11',
        updatedAt: '2026-04-11',
        keywords: [
          'zone 2 cardio',
          'zone 2 heart rate',
          'zone 2 training',
          'zone 2 for fat loss',
          'zone 2 walking',
        ],
        alternateNames: [
          'zone 2 training',
          'aerobic zone 2',
          'zone 2 heart rate training',
          'zone 2 running',
        ],
        intro: [
          'Zone 2 cardio became one of the biggest fitness buzzwords because it promises serious results without brutal workouts. That is exactly why many people are interested in it.',
          'The good news is that zone 2 does not need to be mysterious. For most beginners, it is simply steady cardio at a pace you can sustain while still holding a conversation.',
        ],
        sections: [
          {
            heading: 'What zone 2 actually means',
            paragraphs: [
              'Zone 2 usually refers to moderate-intensity aerobic work, often around 60% to 70% of maximum heart rate depending on the model your device uses. That is why watch numbers can vary slightly from app to app.',
              'A simpler test is the talk test. You should be breathing harder than at rest, but still able to speak in short sentences without feeling like you are forcing words out.',
            ],
            bullets: [
              'Brisk walking, incline treadmill walking, cycling, rowing, and easy jogging can all work.',
              'If the pace feels too easy, stay patient. Zone 2 is supposed to feel controlled.',
              'If you are gasping, you have probably drifted above zone 2.',
            ],
          },
          {
            heading: 'Why people care about zone 2',
            paragraphs: [
              'Zone 2 is useful because it is recoverable. You can do enough of it each week to build aerobic fitness without burying your legs or nervous system the way repeated hard intervals can.',
              'That makes it especially valuable for beginners, lifters who already do hard strength sessions, and busy people who need something sustainable.',
            ],
            bullets: [
              'It can improve cardiovascular fitness and work capacity.',
              'It is easier to recover from than repeated HIIT sessions.',
              'It gives you a simple way to add cardio without wrecking strength training.',
            ],
          },
          {
            heading: 'Zone 2 for fat loss: helpful, not magical',
            paragraphs: [
              'Zone 2 is often marketed as the perfect fat-burning zone, but that phrase gets oversold. Fat loss still depends mostly on total calorie balance and long-term consistency.',
              'What zone 2 does well is help you burn energy, improve fitness, and add movement you can recover from. That makes it easier to stay active enough to support fat loss over months instead of just one hard week.',
            ],
            bullets: [
              'Use zone 2 to support fat loss, not to replace nutrition basics.',
              'Combine it with strength training if your goal includes better body composition.',
              'Choose durations you can repeat weekly instead of chasing the longest possible session.',
            ],
          },
          {
            heading: 'Simple beginner plan and common mistakes',
            paragraphs: [
              'Start with two or three zone 2 sessions per week lasting 25 to 45 minutes. If you lift weights, place them on easy days or after lifting when the goal is extra cardio volume rather than peak performance.',
              'The most common mistake is turning every session into medium-hard cardio because it feels more productive. Zone 2 works precisely because it stays controlled enough to repeat consistently.',
            ],
            bullets: [
              'Begin with walking if running pushes your heart rate too high.',
              'Use incline before speed when you want more challenge without breaking into a run.',
              'Let the watch guide you, but use effort and breathing as your final check.',
            ],
          },
        ],
        faq: [
          {
            question: 'Do I need a smartwatch for zone 2 cardio?',
            answer:
              'No. A smartwatch helps, but the talk test and a steady conversational pace are good enough for most beginners.',
          },
          {
            question: 'Can I do zone 2 every day?',
            answer:
              'Some people can, but most beginners do better starting with two to four weekly sessions and building from there alongside strength work and recovery.',
          },
          {
            question: 'What if my heart rate rises too fast while running?',
            answer:
              'Switch to brisk walking, add an incline, or alternate easy jogs with walking. For many beginners, walking is the better zone 2 tool.',
          },
        ],
        ctaTitle: 'Keep cardio simple enough to stay consistent',
        ctaDescription:
          'Plan workouts, track sessions, and build a balanced training week with MyFitnessGoals.',
        ctaPrimary: 'View features',
        ctaSecondary: 'Contact the team',
      },
      hr: {
        title: 'Zona 2 kardio: puls, prednosti i plan za početnike',
        description:
          'Praktičan vodič za zonu 2 kardio koji objašnjava puls, prednosti, očekivanja za mršavljenje i jednostavne načine kako krenuti hodanjem, biciklom ili hodanjem na nagibu.',
        excerpt:
          'Zona 2 kardio popularan je jer je dovoljno zahtjevan da ima smisla, a dovoljno lagan da se od njega možete oporaviti. Evo kako ga koristiti bez nepotrebnog kompliciranja.',
        category: 'Kardio',
        readTime: '8 min čitanja',
        publishedAt: '2026-04-11',
        updatedAt: '2026-04-11',
        keywords: [
          'zona 2 kardio',
          'puls zona 2',
          'zona 2 trening',
          'zona 2 za mršavljenje',
          'hodanje u zoni 2',
        ],
        alternateNames: ['kardio zona 2', 'trening u zoni 2', 'zona 2 trčanje', 'aerobna zona 2'],
        intro: [
          'Zona 2 kardio postala je jedan od najvećih fitness buzzworda jer obećava ozbiljne rezultate bez brutalnih treninga. Upravo zato toliko ljudi traži jednostavno objašnjenje.',
          'Dobra vijest je da zona 2 ne mora biti mistična. Za većinu početnika to je jednostavno kontinuirani kardio u tempu koji možete držati dok još uvijek možete razgovarati.',
        ],
        sections: [
          {
            heading: 'Što zona 2 zapravo znači',
            paragraphs: [
              'Zona 2 najčešće označava aerobni rad umjerenog intenziteta, otprilike oko 60% do 70% maksimalnog pulsa, ovisno o modelu koji vaš uređaj koristi. Zato se brojevi na satovima i aplikacijama mogu malo razlikovati.',
              'Jednostavniji test je test razgovora. Trebali biste disati jače nego u mirovanju, ali i dalje moći izgovoriti kraće rečenice bez osjećaja da se borite za zrak.',
            ],
            bullets: [
              'Brže hodanje, hodanje na nagibu, bicikl, veslanje i lagano trčanje mogu svi poslužiti.',
              'Ako tempo djeluje prelagano, budite strpljivi. Zona 2 treba djelovati kontrolirano.',
              'Ako hvatate zrak, vjerojatno ste otišli iznad zone 2.',
            ],
          },
          {
            heading: 'Zašto je ljudima zona 2 zanimljiva',
            paragraphs: [
              'Zona 2 je korisna jer se od nje možete oporaviti. Možete skupiti dovoljno rada kroz tjedan za razvoj aerobne baze bez osjećaja da su vam noge i živčani sustav stalno razbijeni kao nakon čestih teških intervala.',
              'To je posebno vrijedno početnicima, ljudima koji već rade teške treninge snage i svima koji trebaju održiv oblik kardija.',
            ],
            bullets: [
              'Može poboljšati kardiovaskularnu spremnost i radni kapacitet.',
              'Lakše se oporavlja nego od stalnih HIIT treninga.',
              'Daje jednostavan način dodavanja kardija bez uništavanja treninga snage.',
            ],
          },
          {
            heading: 'Zona 2 za mršavljenje: korisna, ali nije magija',
            paragraphs: [
              'Zona 2 se često prodaje kao savršena zona za sagorijevanje masti, ali ta fraza se lako pretjera. Mršavljenje i dalje najviše ovisi o ukupnoj kalorijskoj bilanci i dugoročnoj dosljednosti.',
              'Ono što zona 2 radi dobro jest da troši energiju, gradi kondiciju i dodaje kretanje od kojeg se možete oporaviti. Zato je dobar alat za mjesece rada, a ne samo za jedan naporan tjedan.',
            ],
            bullets: [
              'Koristite zonu 2 kao podršku mršavljenju, ne kao zamjenu za osnove prehrane.',
              'Kombinirajte je s treningom snage ako želite bolju tjelesnu kompoziciju.',
              'Birajte trajanje koje možete ponavljati svaki tjedan umjesto najduljeg mogućeg treninga.',
            ],
          },
          {
            heading: 'Jednostavan plan za početnike i česte greške',
            paragraphs: [
              'Krenite s dva do tri treninga zone 2 tjedno u trajanju od 25 do 45 minuta. Ako trenirate snagu, smjestite ih na lakše dane ili nakon treninga snage kada je cilj dodatni kardio volumen.',
              'Najčešća greška je pretvoriti svaki trening u srednje teški kardio jer djeluje produktivnije. Zona 2 radi upravo zato što ostaje dovoljno kontrolirana da je možete ponavljati.',
            ],
            bullets: [
              'Počnite hodanjem ako vam trčanje odmah diže puls previsoko.',
              'Za veći izazov prvo koristite nagib prije brzine.',
              'Sat neka vam pomaže, ali osjećaj napora i disanje neka budu završna provjera.',
            ],
          },
        ],
        faq: [
          {
            question: 'Što je kardio zona 2 i treba li mi pametni sat da ju pratim?',
            answer:
              'Kardio zona 2 je aerobni rad umjerenog intenziteta, otprilike 60 do 70 posto maksimalnog pulsa. Pametni sat pomaže, ali test razgovora i stabilan tempo pri kojem još uvijek možete pričati dovoljni su za većinu početnika.',
          },
          {
            question: 'Mogu li raditi zonu 2 svaki dan?',
            answer:
              'Neki mogu, ali većina početnika bolje prolazi ako krene s dva do četiri treninga tjedno i gradi od tamo uz trening snage i oporavak.',
          },
          {
            question: 'Što ako mi puls prebrzo raste dok trčim?',
            answer:
              'Prebacite se na brzo hodanje, koristite nagib ili izmjenjujte lagano trčanje i hodanje. Za mnoge početnike hodanje je bolji alat za zonu 2.',
          },
        ],
        ctaTitle: 'Neka kardio ostane dovoljno jednostavan da ga stvarno radite',
        ctaDescription:
          'Planirajte treninge, pratite sesije i složite uravnotežen tjedan treninga uz MyFitnessGoals.',
        ctaPrimary: 'Pogledajte značajke',
        ctaSecondary: 'Kontaktirajte tim',
      },
    },
  },
  {
    id: 'body-recomposition',
    slug: {
      en: 'body-recomposition-lose-fat-build-muscle',
      hr: 'rekompozicija-tijela-gubitak-masti-izgradnja-misica',
    },
    content: {
      en: {
        title: 'Body Recomposition Guide: How To Lose Fat and Build Muscle at the Same Time',
        description:
          'A beginner-friendly guide to body recomposition with practical nutrition, training, and recovery advice for people who want better body composition without extreme bulking or cutting.',
        excerpt:
          'Body recomposition is the goal behind countless fitness transformations: less fat, more muscle, better performance. The idea is real, but the process works best when expectations stay realistic.',
        category: 'Training',
        readTime: '9 min read',
        publishedAt: '2026-04-11',
        updatedAt: '2026-04-11',
        keywords: [
          'body recomposition',
          'body recomp',
          'lose fat and build muscle',
          'body recomposition diet',
          'body recomp workout',
        ],
        alternateNames: [
          'body recomp',
          'recomposition training',
          'cutting and bulking at the same time',
          'lean gains',
        ],
        intro: [
          'Body recomposition is one of the most attractive phrases in fitness because it promises what most people actually want: a leaner look, more muscle, and better performance without extreme bulking or cutting.',
          'The concept is real, but it is often explained badly. Most people do not fail because recomposition is impossible. They fail because they expect fast results while training, eating, and recovering like they are winging it.',
        ],
        sections: [
          {
            heading: 'What body recomposition really means',
            paragraphs: [
              'Body recomposition means reducing body fat while increasing or preserving muscle mass. The scale may move slowly or sometimes barely move at all, even when your body is clearly changing.',
              'That is why recomposition frustrates people who only track body weight. Better progress markers include waist measurements, progress photos, gym performance, and how clothes fit.',
            ],
            bullets: [
              'The goal is better body composition, not only a lower scale number.',
              'Visible progress can happen even when body weight changes slowly.',
              'Strength training is the anchor of the whole process.',
            ],
          },
          {
            heading: 'Who gets the best recomposition results',
            paragraphs: [
              'Beginners, people returning after a long break, and people with higher body fat usually have the best chance of losing fat and gaining muscle at the same time. Their bodies often respond well to improved training and better nutrition habits.',
              'The more advanced you are, the slower recomposition tends to be. Experienced lifters often need more specific phases because the room for simultaneous progress becomes smaller.',
            ],
            bullets: [
              'Beginners often do better with recomposition than with aggressive bulking or cutting.',
              'Returning lifters can regain lost muscle surprisingly well.',
              'Advanced trainees usually need more patience and tighter programming.',
            ],
          },
          {
            heading: 'Nutrition and training rules that matter most',
            paragraphs: [
              'Recomposition usually works best around maintenance calories or a small calorie deficit, not a crash diet. Protein stays high, meals stay regular, and training needs to create a strong enough reason for the body to keep or build muscle.',
              'That means resistance training with clear progression. More reps, more load, better technique, or more total work over time all count. Random hard workouts do not.',
            ],
            bullets: [
              'Keep protein high and spread it across the day.',
              'Lift weights or use challenging resistance at least three times per week.',
              'Use cardio to support fitness and activity, not to erase poor nutrition.',
            ],
          },
          {
            heading: 'How to judge progress without scale obsession',
            paragraphs: [
              'Recomposition is usually slower than a hard cut, so impatience ruins many good plans. Give the process four to eight weeks before making big decisions.',
              'If your waist is trending down, your lifts are stable or improving, and your energy is decent, the plan may be working even if the scale is not dramatic.',
            ],
            bullets: [
              'Track weekly average body weight, not single weigh-ins.',
              'Take progress photos in the same lighting and pose.',
              'Judge success by body composition and performance together.',
            ],
          },
        ],
        faq: [
          {
            question: 'Do I need to eat at maintenance for body recomposition?',
            answer:
              'Not always. Many people do well at maintenance or a small calorie deficit, especially if they are beginners or have more fat to lose.',
          },
          {
            question: 'Can I still do cardio during recomposition?',
            answer:
              'Yes. Cardio can help health, recovery, and total activity, but it should support your strength training instead of constantly interfering with it.',
          },
          {
            question: 'How long does body recomposition take?',
            answer:
              'Usually longer than people want. Think in blocks of weeks and months, not days. The goal is steady improvement, not a two-week transformation.',
          },
        ],
        ctaTitle: 'Track the changes the scale misses',
        ctaDescription:
          'Use MyFitnessGoals to log workouts, follow progression, and stay consistent while body composition improves over time.',
        ctaPrimary: 'Start with MyFitnessGoals',
        ctaSecondary: 'Contact us',
      },
      hr: {
        title: 'Rekompozicija tijela: kako istovremeno gubiti mast i graditi mišiće',
        description:
          'Vodič za početnike o rekompoziciji tijela s praktičnim savjetima za prehranu, trening i oporavak za sve koji žele bolju tjelesnu kompoziciju bez ekstremnog bulkinga i cuta.',
        excerpt:
          'Rekompozicija tijela stoji iza mnogih fitness transformacija: manje masti, više mišića i bolja izvedba. Ideja je stvarna, ali najbolje radi kada su očekivanja realna.',
        category: 'Trening',
        readTime: '9 min čitanja',
        publishedAt: '2026-04-11',
        updatedAt: '2026-04-11',
        keywords: [
          'rekompozicija tijela',
          'body recomp',
          'gubitak masti i izgradnja mišića',
          'prehrana za rekompoziciju',
          'trening za rekompoziciju',
        ],
        alternateNames: [
          'rekompozicija tela',
          'telesna rekompozicija',
          'rekompozicija tjela',
          'gubitak masti i izgradnja mišića istovremeno',
        ],
        intro: [
          'Rekompozicija tijela jedan je od najprivlačnijih pojmova u fitnessu jer obećava ono što većina ljudi zapravo želi: manje masnog tkiva, više mišića i bolju izvedbu bez ekstremnog bulkinga i cuta.',
          'Koncept je stvaran, ali se često loše objašnjava. Većina ne zapne zato što je rekompozicija nemoguća, nego zato što očekuju brze rezultate dok treniraju, jedu i oporavljaju se bez jasnog plana.',
        ],
        sections: [
          {
            heading: 'Što rekompozicija tijela zapravo znači',
            paragraphs: [
              'Rekompozicija tijela znači smanjenje masnog tkiva uz povećanje ili očuvanje mišićne mase. Broj na vagi može se mijenjati sporo, a ponekad i jedva primjetno, iako se tijelo očito mijenja.',
              'Zato rekompozicija frustrira ljude koji prate samo tjelesnu težinu. Bolji pokazatelji napretka su opseg struka, fotografije napretka, izvedba u teretani i to kako vam odjeća stoji.',
            ],
            bullets: [
              'Cilj je bolja tjelesna kompozicija, a ne samo manji broj na vagi.',
              'Vidljiv napredak moguć je i kad se težina mijenja sporo.',
              'Trening snage je osnova cijelog procesa.',
            ],
          },
          {
            heading: 'Tko ima najbolje šanse za rekompoziciju',
            paragraphs: [
              'Početnici, ljudi koji se vraćaju nakon duže pauze i osobe s višim udjelom masnog tkiva obično imaju najbolju šansu istovremeno gubiti mast i graditi mišiće. Tijelo često dobro reagira na bolji trening i bolje prehrambene navike.',
              'Što ste napredniji, to je rekompozicija obično sporija. Iskusni vježbači češće trebaju specifičnije faze jer je prostor za istovremeni napredak manji.',
            ],
            bullets: [
              'Početnicima je rekompozicija često bolja od agresivnog bulkinga ili cuta.',
              'Ljudi koji se vraćaju treningu često dobro vraćaju izgubljene mišiće.',
              'Napredni vježbači trebaju više strpljenja i precizniji plan.',
            ],
          },
          {
            heading: 'Pravila prehrane i treninga koja su najvažnija',
            paragraphs: [
              'Rekompozicija najčešće najbolje radi oko kalorija održavanja ili uz mali kalorijski deficit, a ne uz crash dijetu. Proteini ostaju visoki, obroci redoviti, a trening mora dati dovoljno jak razlog tijelu da zadrži ili izgradi mišiće.',
              'To znači trening otpora s jasnom progresijom. Više ponavljanja, veće opterećenje, bolja tehnika ili više ukupnog rada kroz vrijeme sve se broji. Nasumični teški treninzi ne.',
            ],
            bullets: [
              'Držite proteine visokima i rasporedite ih kroz dan.',
              'Trenirajte s utezima ili izazovnim otporom barem tri puta tjedno.',
              'Kardio koristite kao podršku kondiciji i aktivnosti, ne kao brisanje loše prehrane.',
            ],
          },
          {
            heading: 'Kako procijeniti napredak bez opsesije vagom',
            paragraphs: [
              'Rekompozicija je obično sporija od agresivnog skidanja kila, pa nestrpljenje uništi mnoge dobre planove. Dajte procesu četiri do osam tjedana prije većih zaključaka.',
              'Ako opseg struka ide dolje, težine ili ponavljanja ostaju stabilni ili rastu, a energija je solidna, plan možda radi čak i ako vaga nije spektakularna.',
            ],
            bullets: [
              'Pratite tjedni prosjek težine, ne pojedinačna vaganja.',
              'Fotografirajte napredak u istom svjetlu i pozi.',
              'Uspjeh procjenjujte kroz tjelesnu kompoziciju i izvedbu zajedno.',
            ],
          },
        ],
        faq: [
          {
            question: 'Moram li jesti na kalorijama održavanja za rekompoziciju tijela?',
            answer:
              'Ne uvijek. Mnogi dobro napreduju na održavanju ili u malom deficitu, posebno ako su početnici ili imaju više masti za izgubiti.',
          },
          {
            question: 'Smijem li raditi kardio tijekom rekompozicije?',
            answer:
              'Da. Kardio može pomoći zdravlju, oporavku i ukupnoj aktivnosti, ali treba podržavati trening snage umjesto da ga stalno ometa.',
          },
          {
            question: 'Koliko mjeseci traje rekompozicija tela?',
            answer:
              'Obično dulje nego što ljudi žele. Za vidljivu promjenu tjelesne kompozicije većini ljudi treba 12 do 24 tjedna dosljednog rada. Razmišljajte u blokovima od više tjedana i mjeseci, a ne u danima — cilj je stabilan napredak, ne transformacija u dva tjedna.',
          },
        ],
        ctaTitle: 'Pratite promjene koje vaga propušta',
        ctaDescription:
          'Koristite MyFitnessGoals za bilježenje treninga, praćenje progresije i održavanje dosljednosti dok se tjelesna kompozicija poboljšava kroz vrijeme.',
        ctaPrimary: 'Započnite s MyFitnessGoals',
        ctaSecondary: 'Kontaktirajte nas',
      },
    },
  },
  {
    id: 'calories-protein',
    slug: {
      en: 'calories-protein-fat-loss-muscle-gain',
      hr: 'kalorije-proteini-mrsavljenje-misici',
    },
    content: {
      en: {
        title: 'How Many Calories and Protein Do You Need to Lose Fat or Build Muscle?',
        description:
          'A practical guide to calories, protein intake, fat loss, and muscle gain for beginners who want a clear nutrition starting point.',
        excerpt:
          'Use this simple framework to estimate maintenance calories, set a realistic calorie target, and choose a protein intake that matches your goal.',
        category: 'Nutrition',
        readTime: '8 min read',
        publishedAt: '2026-04-08',
        updatedAt: '2026-04-08',
        keywords: [
          'calories for fat loss',
          'protein for muscle gain',
          'tdee calculator',
          'how much protein do I need',
          'calorie deficit guide',
        ],
        alternateNames: [
          'calorie calculator',
          'protein intake calculator',
          'macros for fat loss',
          'macros for muscle gain',
        ],
        intro: [
          'Most people do not need a complicated meal plan. They need a reliable starting point that tells them how much to eat and how much protein to aim for.',
          'If your goal is fat loss or muscle gain, calories control the direction and protein helps protect or build lean mass. The rest is consistency.',
        ],
        sections: [
          {
            heading: 'Start with maintenance calories',
            paragraphs: [
              'Maintenance calories are the amount of food that roughly keeps your body weight stable. Your true number depends on body size, daily activity, training volume, sleep, and stress.',
              'You can start with an estimate, but your body weight trend over two to three weeks matters more than any formula. If your average weekly weight is stable, you are close to maintenance.',
            ],
            bullets: [
              'Fat loss: aim for a moderate calorie deficit, not an aggressive crash diet.',
              'Muscle gain: aim for a small calorie surplus so progress is steady and body fat stays under control.',
              'Maintenance and recomposition: keep calories near maintenance if you are a beginner returning to training.',
            ],
          },
          {
            heading: 'How much protein should you eat?',
            paragraphs: [
              'Protein helps recovery, preserves muscle during dieting, and supports muscle growth when training is hard enough. It is usually the first nutrition habit to fix.',
              'A practical target for most active adults is around 2 grams of protein per kilogram of body weight per day. Spread that intake across your meals instead of chasing a single giant dinner.',
            ],
            bullets: [
              'Fat loss: keep protein high so you protect muscle while eating fewer calories.',
              'Muscle gain: keep protein high enough, but remember that training quality and total calories still matter.',
              'If you struggle to hit your target, start by improving breakfast and post-workout meals first.',
            ],
          },
          {
            heading: 'Adjust based on your goal',
            paragraphs: [
              'If fat loss stalls for two to three weeks, your real calorie intake may be higher than you think or your activity may have dropped. Tighten portions, improve consistency, or add a bit more movement before making drastic cuts.',
              'If muscle gain is not happening, check whether training performance is improving. If lifts, reps, and recovery stay flat for weeks, you may need slightly more food or a better program.',
            ],
            bullets: [
              'Track body weight averages, not single-day fluctuations.',
              'Use waist measurements, progress photos, and gym performance alongside the scale.',
              'Keep one nutrition change in place long enough to judge it properly.',
            ],
          },
          {
            heading: 'Simple beginner meal structure',
            paragraphs: [
              'A simple plate works better than an over-engineered plan. Build each meal around protein, produce, and a clear carb or fat source that matches your energy needs.',
              'This keeps decisions easy, helps portion control, and works for both English and Croatian audiences because the food examples can stay local and practical.',
            ],
            bullets: [
              'Protein: eggs, Greek yogurt, chicken, tuna, lean beef, cottage cheese, whey.',
              'Carbs: oats, rice, potatoes, fruit, bread, pasta.',
              'Fats: olive oil, nuts, avocado, cheese, nut butters.',
              'Vegetables: choose what you will actually eat consistently.',
            ],
          },
        ],
        faq: [
          {
            question: 'Do I need to count calories forever?',
            answer:
              'No. Many people only count for a few weeks to learn portions and then switch to a simpler meal structure.',
          },
          {
            question: 'Should I prioritize calories or protein first?',
            answer:
              'If you can only improve one thing first, fix protein intake and meal consistency. Then adjust total calories based on your goal.',
          },
          {
            question: 'Can I lose fat and build muscle at the same time?',
            answer:
              'Beginners, people returning after a break, and people with higher body fat often can. It is slower than focusing on one goal, but it is realistic.',
          },
        ],
        ctaTitle: 'Turn the plan into action',
        ctaDescription:
          'Track workouts, monitor progress, and stay consistent with a routine that matches your nutrition goal.',
        ctaPrimary: 'Explore MyFitnessGoals',
        ctaSecondary: 'Contact the team',
      },
      hr: {
        title: 'Koliko kalorija i proteina trebate za mršavljenje ili izgradnju mišića?',
        description:
          'Praktičan vodič za kalorije, unos proteina, mršavljenje i izgradnju mišića za početnike koji žele jasan početak.',
        excerpt:
          'Iskoristite ovaj jednostavan okvir za procjenu kalorija održavanja, postavljanje realnog kalorijskog cilja i odabir unosa proteina prema svom cilju.',
        category: 'Prehrana',
        readTime: '8 min čitanja',
        publishedAt: '2026-04-08',
        updatedAt: '2026-04-08',
        keywords: [
          'kalorije za mršavljenje',
          'proteini za mišićnu masu',
          'tdee kalkulator',
          'koliko proteina trebam',
          'kalorijski deficit',
        ],
        alternateNames: [
          'kalkulator kalorija',
          'koliko proteina dnevno',
          'proteini za izgradnju mišića',
          'kalorijski deficit za mršavljenje',
          'koliko proteina dnevno kalkulator',
        ],
        intro: [
          'Većini ljudi ne treba kompliciran plan prehrane. Treba im pouzdana početna točka koja govori koliko jesti i koliko proteina ciljati.',
          'Ako vam je cilj mršavljenje ili izgradnja mišića, kalorije određuju smjer, a proteini pomažu očuvati ili izgraditi mišićnu masu. Ostalo je dosljednost.',
        ],
        sections: [
          {
            heading: 'Počnite s kalorijama održavanja',
            paragraphs: [
              'Kalorije održavanja su količina hrane koja otprilike održava vašu tjelesnu težinu stabilnom. Stvarni broj ovisi o tjelesnoj građi, dnevnoj aktivnosti, volumenu treninga, snu i stresu.',
              'Možete krenuti s procjenom, ali trend tjelesne težine kroz dva do tri tjedna važniji je od bilo koje formule. Ako je prosjek težine stabilan, blizu ste održavanja.',
            ],
            bullets: [
              'Mršavljenje: ciljajte umjeren kalorijski deficit, ne agresivnu dijetu.',
              'Izgradnja mišića: ciljajte mali kalorijski suficit kako bi napredak bio stabilan, a višak masnog tkiva pod kontrolom.',
              'Održavanje i recomposition: ostanite blizu održavanja ako ste početnik ili se vraćate treninzima.',
            ],
          },
          {
            heading: 'Koliko proteina trebate jesti?',
            paragraphs: [
              'Proteini pomažu oporavku, čuvaju mišiće tijekom dijete i podržavaju rast mišića kada je trening dovoljno kvalitetan. To je često prva prehrambena navika koju treba popraviti.',
              'Praktičan cilj za većinu aktivnih odraslih osoba je oko 2 grama proteina po kilogramu tjelesne težine dnevno. Rasporedite unos kroz dan umjesto da sve ostane za večeru.',
            ],
            bullets: [
              'Mršavljenje: držite proteine višima kako biste sačuvali mišiće dok jedete manje kalorija.',
              'Izgradnja mišića: unos proteina mora biti dovoljno visok, ali i dalje su bitni kvaliteta treninga i ukupne kalorije.',
              'Ako teško pogađate cilj, prvo poboljšajte doručak i obrok nakon treninga.',
            ],
          },
          {
            heading: 'Prilagodite prema cilju',
            paragraphs: [
              'Ako mršavljenje stane na dva do tri tjedna, stvarni unos kalorija možda je viši nego što mislite ili vam je dnevna aktivnost pala. Prvo pooštrite porcije, poboljšajte dosljednost ili dodajte malo više kretanja prije velikih rezova.',
              'Ako nema napretka u izgradnji mišića, provjerite poboljšava li se izvedba na treningu. Ako su težine, ponavljanja i oporavak tjednima ravni, možda trebate malo više hrane ili bolji program.',
            ],
            bullets: [
              'Pratite prosjek težine, ne dnevne oscilacije.',
              'Uz vagu koristite mjerenje struka, fotografije napretka i izvedbu u teretani.',
              'Svaku promjenu u prehrani držite dovoljno dugo da je možete pošteno procijeniti.',
            ],
          },
          {
            heading: 'Jednostavna struktura obroka za početnike',
            paragraphs: [
              'Jednostavan tanjur radi bolje od prekompliciranog plana. Svaki obrok gradite oko proteina, povrća i jasnog izvora ugljikohidrata ili masti koji odgovara vašim energetskim potrebama.',
              'Tako odluke ostaju lake, porcije su pod kontrolom, a pristup funkcionira i za hrvatsku i za englesku publiku jer primjeri hrane mogu ostati lokalni i praktični.',
            ],
            bullets: [
              'Proteini: jaja, grčki jogurt, piletina, tuna, nemasna junetina, svježi sir, whey.',
              'Ugljikohidrati: zob, riža, krumpir, voće, kruh, tjestenina.',
              'Masti: maslinovo ulje, orašasti plodovi, avokado, sir, kikiriki maslac.',
              'Povrće: birajte ono koje ćete stvarno jesti redovito.',
            ],
          },
        ],
        faq: [
          {
            question: 'Moram li brojati kalorije zauvijek?',
            answer:
              'Ne. Mnogi broje nekoliko tjedana da nauče porcije, a zatim prijeđu na jednostavniju strukturu obroka.',
          },
          {
            question: 'Trebam li prvo paziti na kalorije ili proteine?',
            answer:
              'Ako prvo možete popraviti samo jednu stvar, popravite unos proteina i dosljednost obroka. Zatim prilagodite ukupne kalorije prema cilju.',
          },
          {
            question: 'Mogu li istovremeno mršaviti i graditi mišiće?',
            answer:
              'Početnici, ljudi koji se vraćaju nakon pauze i osobe s višim postotkom masnog tkiva često mogu. Sporije je nego fokus na jedan cilj, ali je realno.',
          },
        ],
        ctaTitle: 'Pretvorite plan u akciju',
        ctaDescription:
          'Pratite treninge, napredak i dosljednost uz rutinu koja odgovara vašem prehrambenom cilju.',
        ctaPrimary: 'Istražite MyFitnessGoals',
        ctaSecondary: 'Kontaktirajte tim',
      },
    },
  },
  {
    id: 'creatine-guide',
    slug: {
      en: 'creatine-guide-benefits-dosage-side-effects',
      hr: 'kreatin-vodic-prednosti-doziranje-nuspojave',
    },
    content: {
      en: {
        title: 'Creatine Guide: Benefits, Dosage, Timing, and Common Mistakes',
        description:
          'Learn what creatine does, how to take it, whether you need a loading phase, and which myths to ignore.',
        excerpt:
          'Creatine is one of the most researched supplements in fitness. Here is the simple version most people actually need.',
        category: 'Supplements',
        readTime: '7 min read',
        publishedAt: '2026-04-08',
        updatedAt: '2026-04-08',
        keywords: [
          'creatine guide',
          'how to take creatine',
          'creatine dosage',
          'creatine side effects',
          'creatine benefits',
        ],
        alternateNames: [
          'how to take creatine',
          'creatine monohydrate',
          'creatine loading',
          'creatine timing',
          'creatine supplement guide',
        ],
        intro: [
          'Creatine keeps showing up because it works, it is affordable, and it is easier to use than most supplement stacks.',
          'The problem is not lack of information. It is too much noisy information. Most people just need a clear answer on dosage, timing, and expectations.',
        ],
        sections: [
          {
            heading: 'What creatine actually does',
            paragraphs: [
              'Creatine helps your body regenerate energy during short, intense efforts. That means it can support better training performance in sprints, heavy sets, repeated efforts, and high-quality gym work.',
              'It is not magic. It helps you train a bit better and recover a bit better, and those small improvements compound over time.',
            ],
          },
          {
            heading: 'How much creatine should you take?',
            paragraphs: [
              'For most people, 5 grams of creatine monohydrate per day is all you need. A loading phase can saturate stores faster, but it is optional.',
            ],
            bullets: [
              'Recommended: 5 g of creatine monohydrate every day.',
              'Loading phase: useful if you want faster saturation, but not required.',
              'Consistency matters far more than exact timing.',
            ],
          },
          {
            heading: 'Best time to take creatine',
            paragraphs: [
              'The best time is the time you will remember every day. With breakfast, after training, or with any regular meal all work if you stay consistent.',
              'You do not need to cycle creatine. You also do not need expensive blends if your goal is basic strength, performance, and muscle support.',
            ],
          },
          {
            heading: 'Common myths and mistakes',
            paragraphs: [
              'Water retention is usually the first fear people mention. Some users may notice a small increase in body weight at the start, but that does not mean fat gain.',
              'Another mistake is expecting creatine to replace training, sleep, or protein intake. Supplements sit on top of the basics. They do not replace them.',
            ],
            bullets: [
              'Choose creatine monohydrate first.',
              'Take it daily instead of only on training days.',
              'Drink normally. You do not need extreme water intake.',
              'Judge results through training performance, not only scale weight.',
            ],
          },
        ],
        faq: [
          {
            question: 'Is creatine only for bodybuilders?',
            answer:
              'No. It can also help recreational lifters, team-sport athletes, and many active adults who train with intensity.',
          },
          {
            question: 'Do women benefit from creatine too?',
            answer:
              'Yes. Creatine is not a male-only supplement. Women can use it for the same reasons: performance, training quality, and support for lean mass.',
          },
          {
            question: 'Do I need to stop using creatine after a few months?',
            answer:
              'No cycling is required for most users. The simpler approach is usually the better one.',
          },
        ],
        ctaTitle: 'Pair smart supplementation with smart training',
        ctaDescription:
          'Use MyFitnessGoals to track your lifts, monitor performance, and see whether your routine is actually improving.',
        ctaPrimary: 'View features',
        ctaSecondary: 'Read more articles',
      },
      hr: {
        title: 'Vodič za kreatin: prednosti, doziranje, vrijeme uzimanja i česte greške',
        description:
          'Saznajte što kreatin radi, kako ga uzimati, treba li loading faza i koje mitove vrijedi ignorirati.',
        excerpt:
          'Kreatin je jedan od najbolje istraženih dodataka prehrani u fitnessu. Ovo je jednostavna verzija koju većina ljudi zaista treba.',
        category: 'Suplementi',
        readTime: '7 min čitanja',
        publishedAt: '2026-04-08',
        updatedAt: '2026-04-08',
        keywords: [
          'vodič za kreatin',
          'kako uzimati kreatin',
          'doziranje kreatina',
          'nuspojave kreatina',
          'prednosti kreatina',
        ],
        alternateNames: [
          'kako se pije kreatin',
          'kreatin monohidrat',
          'kada piti kreatin',
          'kreatin upotreba',
          'kreatin doziranje',
        ],
        intro: [
          'Kreatin se stalno pojavljuje jer djeluje, pristupačan je i jednostavniji je za korištenje od većine kombinacija suplemenata.',
          'Problem nije manjak informacija nego previše šuma. Većini ljudi treba jasan odgovor o doziranju, vremenu uzimanja i očekivanjima.',
        ],
        sections: [
          {
            heading: 'Što kreatin zapravo radi',
            paragraphs: [
              'Kreatin pomaže tijelu da brže obnovi energiju tijekom kratkih, intenzivnih napora. To znači bolju izvedbu u sprintovima, teškim serijama, ponavljanim naporima i kvalitetnijem radu u teretani.',
              'Nije čarolija. Pomaže vam da trenirate malo bolje i oporavljate se malo bolje, a te male razlike s vremenom postanu značajne.',
            ],
          },
          {
            heading: 'Koliko kreatina trebate uzimati?',
            paragraphs: [
              'Za većinu ljudi dovoljan je unos od 5 grama kreatin monohidrata dnevno. Loading faza može brže zasititi zalihe, ali nije obavezna.',
            ],
            bullets: [
              'Preporučeno: 5 g kreatin monohidrata svaki dan.',
              'Loading faza: korisna ako želite bržu zasićenost, ali nije nužna.',
              'Dosljednost je puno važnija od točnog vremena uzimanja.',
            ],
          },
          {
            heading: 'Najbolje vrijeme za uzimanje kreatina',
            paragraphs: [
              'Najbolje vrijeme je ono koje ćete zapamtiti svaki dan. Uz doručak, nakon treninga ili uz bilo koji redoviti obrok sve funkcionira ako ste dosljedni.',
              'Ne morate ciklirati kreatin. Također ne trebate skupe mješavine ako vam je cilj osnovna podrška snazi, izvedbi i mišićnoj masi.',
            ],
          },
          {
            heading: 'Česti mitovi i greške',
            paragraphs: [
              'Zadržavanje vode je obično prvi strah koji ljudi spomenu. Neki korisnici mogu primijetiti malo povećanje tjelesne težine na početku, ali to ne znači povećanje masnog tkiva.',
              'Druga greška je očekivati da kreatin zamijeni trening, san ili unos proteina. Suplementi dolaze na vrh osnove, ne umjesto osnove.',
            ],
            bullets: [
              'Prvo birajte kreatin monohidrat.',
              'Uzimajte ga svaki dan, ne samo na dane treninga.',
              'Pijte normalno. Ne trebate pretjerani unos vode.',
              'Rezultate procjenjujte kroz izvedbu na treningu, ne samo kroz broj na vagi.',
            ],
          },
        ],
        faq: [
          {
            question: 'Je li kreatin samo za bodybuildere?',
            answer:
              'Ne. Može pomoći i rekreativcima, sportašima ekipnih sportova i mnogim aktivnim odraslim osobama koje treniraju intenzivno.',
          },
          {
            question: 'Imaju li i žene koristi od kreatina?',
            answer:
              'Da. Kreatin nije suplement samo za muškarce. Žene ga mogu koristiti iz istih razloga: izvedba, kvaliteta treninga i podrška mišićnoj masi.',
          },
          {
            question: 'Kako se pije kreatin svaki dan i moram li ga ciklirati?',
            answer:
              'Najjednostavnije je popiti 5 grama kreatin monohidrata uz čašu vode, soka ili uz neki obrok. Vrijeme uzimanja manje je važno od dosljednosti. Za većinu korisnika cikliranje nije potrebno — jednostavniji pristup je obično bolji.',
          },
        ],
        ctaTitle: 'Povežite pametnu suplementaciju s pametnim treningom',
        ctaDescription:
          'Koristite MyFitnessGoals za praćenje težina, izvedbe i stvarnog napretka vaše rutine.',
        ctaPrimary: 'Pogledajte značajke',
        ctaSecondary: 'Pročitajte još članaka',
      },
    },
  },
  {
    id: 'home-workout',
    slug: {
      en: 'home-workout-plan-for-beginners',
      hr: 'trening-kod-kuce-za-pocetnike',
    },
    content: {
      en: {
        title: 'Home Workout Plan for Beginners: Simple Weekly Routine That Actually Works',
        description:
          'A realistic beginner home workout plan with simple weekly structure, exercise ideas, and progression tips.',
        excerpt:
          'If you want to start training at home without overthinking equipment, this simple routine is the best place to begin.',
        category: 'Training',
        readTime: '7 min read',
        publishedAt: '2026-04-08',
        updatedAt: '2026-04-08',
        keywords: [
          'home workout plan beginner',
          'workout at home without equipment',
          'weekly home workout routine',
          'beginner full body workout',
          'fitness app home training',
        ],
        alternateNames: [
          'home workout for beginners',
          'no equipment workout',
          'home gym routine for beginners',
          'beginner workout plan at home',
        ],
        intro: [
          'A beginner home plan should not try to do everything. It should help you train regularly, learn movement patterns, and build confidence.',
          'The fastest way to quit is to copy an advanced program built for people with more equipment, more recovery, and more experience than you.',
        ],
        sections: [
          {
            heading: 'The goal of a beginner home routine',
            paragraphs: [
              'The first goal is consistency, not exhaustion. If you can complete three solid sessions every week for two months, you are already ahead of most people who keep restarting.',
              'A full-body structure works well because it keeps frequency high and spreads the training load across the week.',
            ],
          },
          {
            heading: 'Simple weekly structure',
            paragraphs: [
              'Start with three main sessions each week and add walks or easy cardio on non-lifting days. Each session should include a squat pattern, push pattern, hinge or posterior-chain pattern, core work, and a little conditioning if time allows.',
            ],
            bullets: [
              'Day 1: squat, push-up variation, glute bridge, plank.',
              'Day 2: split squat, row variation or band pull, hip hinge pattern, dead bug.',
              'Day 3: repeat full body with small progression in reps or control.',
            ],
          },
          {
            heading: 'How to progress without a gym',
            paragraphs: [
              'Progression at home can come from more reps, slower tempo, better control, shorter rest, or more difficult exercise variations. You do not need heavy equipment to make a beginner program effective.',
              'The key is to write things down. If last week you did 8 controlled push-ups and this week you do 10, that is real progress.',
            ],
            bullets: [
              'Add reps before adding complexity.',
              'Use backpacks, bands, or dumbbells if available, but do not depend on them.',
              'Keep one or two reps in reserve instead of training to failure every set.',
            ],
          },
          {
            heading: 'What most beginners get wrong',
            paragraphs: [
              'Many people switch routines too quickly. They train hard for five days, get sore, then disappear for a week. That pattern feels productive but leads nowhere.',
              'Another mistake is ignoring recovery. Sleep, step count, and basic protein intake still matter even if your training happens in the living room.',
            ],
          },
        ],
        faq: [
          {
            question: 'Can I build muscle with home workouts?',
            answer:
              'Yes, especially as a beginner. You need enough effort, progression, and consistency more than fancy equipment.',
          },
          {
            question: 'How long should a home workout last?',
            answer:
              'For most beginners, 30 to 45 minutes is enough if the session is focused and repeated consistently.',
          },
          {
            question: 'Do I need equipment?',
            answer:
              'No. Equipment helps, but bodyweight movements plus a clear progression plan are enough to start.',
          },
        ],
        ctaTitle: 'Keep the routine simple and trackable',
        ctaDescription:
          'Plan sessions, log workouts, and build consistency with MyFitnessGoals on mobile and web.',
        ctaPrimary: 'Start with MyFitnessGoals',
        ctaSecondary: 'Contact us',
      },
      hr: {
        title: 'Plan treninga kod kuće za početnike: jednostavna tjedna rutina koja stvarno radi',
        description:
          'Realističan plan treninga kod kuće za početnike s jednostavnom tjednom strukturom, idejama za vježbe i savjetima za napredak.',
        excerpt:
          'Ako želite početi trenirati kod kuće bez kompliciranja oko opreme, ova jednostavna rutina je najbolja početna točka.',
        category: 'Trening',
        readTime: '7 min čitanja',
        publishedAt: '2026-04-08',
        updatedAt: '2026-04-08',
        keywords: [
          'trening kod kuće početnici',
          'vježbanje kod kuće bez opreme',
          'tjedni plan treninga kod kuće',
          'početnički full body trening',
          'fitness aplikacija za trening',
        ],
        alternateNames: [
          'plan treninga za početnike kod kuće',
          'vježbanje kod kuće',
          'kućni trening bez opreme',
          'trening za početnike',
          'plan treninga kod kuće za žene',
        ],
        intro: [
          'Početnički plan za kućni trening ne treba pokušati pokriti sve. Treba vam pomoći trenirati redovito, naučiti osnovne obrasce kretanja i izgraditi samopouzdanje.',
          'Najbrži način da odustanete je kopirati napredni program napravljen za ljude s više opreme, više oporavka i više iskustva.',
        ],
        sections: [
          {
            heading: 'Cilj početničke rutine kod kuće',
            paragraphs: [
              'Prvi cilj je dosljednost, a ne iscrpljenost. Ako možete odraditi tri dobra treninga tjedno kroz dva mjeseca, već ste ispred većine ljudi koji stalno kreću ispočetka.',
              'Full-body struktura dobro funkcionira jer održava učestalost visokom i raspoređuje opterećenje kroz tjedan.',
            ],
          },
          {
            heading: 'Jednostavna tjedna struktura',
            paragraphs: [
              'Krenite s tri glavna treninga tjedno i dodajte šetnje ili lagani cardio u dane bez treninga snage. Svaki trening treba imati čučanj, potisak, hinge ili stražnji lanac, core i malo kondicije ako imate vremena.',
            ],
            bullets: [
              'Dan 1: čučanj, varijacija skleka, glute bridge, plank.',
              'Dan 2: bugarski čučanj ili iskorak, varijacija veslanja ili guma, hinge obrazac, dead bug.',
              'Dan 3: ponovite full body uz mali napredak u ponavljanjima ili kontroli.',
            ],
          },
          {
            heading: 'Kako napredovati bez teretane',
            paragraphs: [
              'Napredak kod kuće može doći kroz više ponavljanja, sporiji tempo, bolju kontrolu, kraći odmor ili teže varijacije vježbi. Ne trebate tešku opremu da bi početnički program bio učinkovit.',
              'Ključ je zapisivati. Ako ste prošli tjedan napravili 8 kontroliranih sklekova, a ovaj tjedan 10, to je stvaran napredak.',
            ],
            bullets: [
              'Dodajte ponavljanja prije nego dodate kompleksnost.',
              'Koristite ruksak, gume ili bučice ako ih imate, ali nemojte o njima ovisiti.',
              'Ostavite jedno do dva ponavljanja u rezervi umjesto da svaku seriju vodite do otkaza.',
            ],
          },
          {
            heading: 'Što početnici najčešće rade krivo',
            paragraphs: [
              'Mnogi prebrzo mijenjaju rutine. Treniraju jako pet dana, dobiju upalu i onda nestanu na tjedan dana. Taj obrazac izgleda produktivno, ali ne vodi nikamo.',
              'Druga greška je ignoriranje oporavka. San, broj koraka i osnovni unos proteina i dalje su važni čak i ako trenirate u dnevnom boravku.',
            ],
          },
        ],
        faq: [
          {
            question: 'Mogu li izgraditi mišiće trenirajući kod kuće?',
            answer:
              'Da, posebno kao početnik. Potrebni su vam dovoljno truda, progresije i dosljednosti više nego skupa oprema.',
          },
          {
            question: 'Koliko bi kućni trening trebao trajati?',
            answer:
              'Za većinu početnika dovoljno je 30 do 45 minuta ako je trening fokusiran i redovit.',
          },
          {
            question: 'Trebam li opremu?',
            answer:
              'Ne. Oprema pomaže, ali pokreti s vlastitom težinom i jasan plan progresije dovoljni su za početak.',
          },
        ],
        ctaTitle: 'Neka rutina ostane jednostavna i mjerljiva',
        ctaDescription:
          'Planirajte treninge, bilježite ih i gradite dosljednost uz MyFitnessGoals na mobitelu i webu.',
        ctaPrimary: 'Započnite s MyFitnessGoals',
        ctaSecondary: 'Kontaktirajte nas',
      },
    },
  },
  {
    id: 'tdee-calorie-guide',
    slug: {
      en: 'tdee-calorie-calculator-how-many-calories-do-you-need',
      hr: 'tdee-kalkulator-kalorija-koliko-kalorija-trebate-dnevno',
    },
    content: {
      en: {
        title: 'TDEE Calorie Calculator: How Many Calories Do You Actually Need?',
        description:
          'Learn how TDEE works, how to calculate your daily calorie needs using BMR, and how to adjust intake for fat loss, muscle gain, or maintenance.',
        excerpt:
          'Most people guess their calorie needs. TDEE gives you a real number based on your body, activity, and goals. Here is how to use it.',
        category: 'Nutrition',
        readTime: '8 min read',
        publishedAt: '2026-04-16',
        updatedAt: '2026-04-16',
        keywords: [
          'TDEE calculator',
          'how many calories do I need',
          'BMR vs TDEE',
          'calorie deficit',
          'daily calorie intake',
          'calories for fat loss',
        ],
        alternateNames: [
          'daily calorie calculator',
          'maintenance calories',
          'how to calculate TDEE',
          'how many calories per day',
          'BMR calculator',
        ],
        intro: [
          'If you have ever searched "how many calories should I eat," you already know the answer is not one-size-fits-all. It depends on your weight, height, age, activity level, and what you are trying to achieve.',
          'That is where TDEE comes in. It stands for Total Daily Energy Expenditure, and it is the most practical starting point for anyone who wants to stop guessing and start tracking.',
        ],
        sections: [
          {
            heading: 'What TDEE actually means',
            paragraphs: [
              'TDEE is the total number of calories your body burns in a day, including exercise, daily movement, digestion, and basic survival functions. It is not a single formula — it combines your Basal Metabolic Rate (BMR) with your activity level.',
              'BMR is what your body burns at complete rest. TDEE adds everything on top: walking, training, fidgeting, digesting food, and even thinking. The difference between BMR and TDEE can be 400 to 1200 calories depending on how active you are.',
            ],
          },
          {
            heading: 'How to calculate your TDEE',
            paragraphs: [
              'The most common approach uses the Mifflin-St Jeor equation to estimate BMR, then multiplies it by an activity factor. It is not perfect, but it is accurate enough to start.',
              'You do not need to memorize the formula. Use a free calculator online or track in an app for two weeks and compare your actual weight change to what the formula predicted. Real-world data always beats estimates.',
            ],
            bullets: [
              'Sedentary (desk job, little exercise): BMR x 1.2',
              'Light activity (1 to 3 sessions per week): BMR x 1.375',
              'Moderate activity (3 to 5 sessions per week): BMR x 1.55',
              'Very active (6 to 7 sessions or physical job): BMR x 1.725',
            ],
          },
          {
            heading: 'How to adjust calories for your goal',
            paragraphs: [
              'Once you know your TDEE, the adjustment is simple in theory but needs patience in practice. For fat loss, a moderate deficit of 300 to 500 calories below TDEE works better than aggressive cuts, which lead to muscle loss and rebound eating.',
              'For muscle gain, add 200 to 400 calories above TDEE. Going higher does not build muscle faster — it just adds fat. The key is eating enough protein and training hard enough to justify the surplus.',
            ],
            bullets: [
              'Fat loss: TDEE minus 300 to 500 calories. Aim for 0.5 to 1 percent body weight loss per week.',
              'Muscle gain: TDEE plus 200 to 400 calories. Expect 1 to 2 kg per month, not all muscle.',
              'Maintenance: eat at TDEE. Useful after a cut or bulk to let your body settle.',
            ],
          },
          {
            heading: 'Common mistakes people make with calories',
            paragraphs: [
              'Underestimating intake is the most common problem. People forget cooking oil, snacks, drinks, and portion sizes. Even a 200-calorie daily error can wipe out a fat-loss deficit.',
              'Another mistake is changing calories too often. Pick a number, stick with it for two to three weeks, then adjust based on results. Weight fluctuates daily, so single-day changes do not mean your calories are wrong.',
            ],
          },
          {
            heading: 'Why protein matters more than most people think',
            paragraphs: [
              'Regardless of whether you are cutting, bulking, or maintaining, protein is the macronutrient that most directly affects your body composition. It preserves muscle during a deficit and supports growth during a surplus.',
              'Aim for 1.6 to 2.2 grams per kilogram of body weight per day. Spread it across three to five meals for best results. If you are in a calorie deficit, keeping protein high is the single most effective thing you can do to protect your muscle mass.',
            ],
          },
        ],
        faq: [
          {
            question: 'Is TDEE accurate?',
            answer:
              'It is an estimate, not a guarantee. Use it as a starting point, track your weight and intake for two to three weeks, and adjust based on real results.',
          },
          {
            question: 'Should I eat less on rest days?',
            answer:
              'You can, but it is not necessary for most people. A consistent daily target is simpler and often easier to stick with than day-to-day adjustments.',
          },
          {
            question: 'What if my weight does not change?',
            answer:
              'If weight stays the same for two to three weeks while you track accurately, your TDEE estimate may be off. Adjust by 100 to 200 calories and wait another two weeks before changing again.',
          },
          {
            question: 'Does cardio change my TDEE?',
            answer:
              'Yes, but less than most people think. An hour of moderate cardio might burn 300 to 500 calories, which is easy to eat back without realizing. Do not use exercise as an excuse to eat significantly more.',
          },
        ],
        ctaTitle: 'Stop guessing, start tracking',
        ctaDescription:
          'MyFitnessGoals helps you plan your nutrition, track workouts, and stay on top of your calorie and protein targets every day.',
        ctaPrimary: 'Start tracking with MyFitnessGoals',
        ctaSecondary: 'Contact the team',
      },
      hr: {
        title: 'TDEE kalkulator kalorija: koliko kalorija vam stvarno treba dnevno?',
        description:
          'Saznajte kako funkcionira TDEE, kako izračunati dnevne kalorije pomoću BMR-a i kako prilagoditi unos za mršavljenje, izgradnju mišića ili održavanje težine.',
        excerpt:
          'Većina ljudi pogodi svoje kalorijske potrebe. TDEE vam daje stvaran broj na temelju vašeg tijela, aktivnosti i ciljeva. Evo kako ga koristiti.',
        category: 'Prehrana',
        readTime: '8 min čitanja',
        publishedAt: '2026-04-16',
        updatedAt: '2026-04-16',
        keywords: [
          'TDEE kalkulator',
          'koliko kalorija trebam dnevno',
          'BMR vs TDEE',
          'kalorijski deficit',
          'dnevni unos kalorija',
          'kalorije za mršavljenje',
        ],
        alternateNames: [
          'kako izračunati TDEE',
          'kalkulator dnevnih kalorija',
          'koliko kalorija dnevno',
          'TDEE kalkulator hrvatski',
          'koliko proteina dnevno kalkulator',
        ],
        intro: [
          'Ako ste ikada tražili "koliko kalorija trebam dnevno", znate da odgovor nije isti za sve. Ovisi o vašoj težini, visini, dobi, razini aktivnosti i ciljevima.',
          'Tu TDEE ulazi u igru. Znači ukupnu dnevnu potrošnju energije i najpraktičnija je polazna točka za svakoga tko želi prestati pogađati i početi pratiti.',
        ],
        sections: [
          {
            heading: 'Što TDEE zapravo znači',
            paragraphs: [
              'TDEE je ukupan broj kalorija koje vaše tijelo sagorijeva tijekom dana, uključujući vježbanje, svakodnevno kretanje, probavu i osnovne funkcije preživljavanja. Nije jedna formula — kombinira vaš bazalni metabolizam (BMR) s razinom aktivnosti.',
              'BMR je ono što vaše tijelo sagorijeva u potpunom mirovanju. TDEE dodaje sve ostalo: hodanje, treniranje, pokrete, probavu hrane, čak i razmišljanje. Razlika između BMR-a i TDEE-a može biti 400 do 1200 kalorija, ovisno o tome koliko ste aktivni.',
            ],
          },
          {
            heading: 'Kako izračunati TDEE',
            paragraphs: [
              'Najčešći pristup koristi Mifflin-St Jeor jednadžbu za procjenu BMR-a, a zatim ga množi s faktorom aktivnosti. Nije savršeno, ali dovoljno točno za početak.',
              'Ne morate pamtiti formulu. Koristite besplatni kalkulator online ili pratite unos dva tjedna i usporedite stvarnu promjenu težine s onim što je formula predvidjela. Stvarni podaci uvijek su bolji od procjena.',
            ],
            bullets: [
              'Sjedilački način života (uredski posao, malo vježbanja): BMR x 1,2',
              'Lagana aktivnost (1 do 3 treninga tjedno): BMR x 1,375',
              'Umjerena aktivnost (3 do 5 treninga tjedno): BMR x 1,55',
              'Visoka aktivnost (6 do 7 treninga ili fizički posao): BMR x 1,725',
            ],
          },
          {
            heading: 'Kako prilagoditi kalorije za vaš cilj',
            paragraphs: [
              'Kada znate svoj TDEE, prilagodba je u teoriji jednostavna, ali zahtijeva straksu u praksi. Za mršavljenje, umjereni deficit od 300 do 500 kalorija ispod TDEE-a bolji je od agresivnog rezanja, koje dovodi do gubitka mišića i prejedanja.',
              'Za izgradnju mišića dodajte 200 do 400 kalorija iznad TDEE-a. Više od toga ne gradi mišiće brže — samo dodaje masti. Ključno je unositi dovoljno proteina i trenirati dovoljno intenzivno da opravdate višak.',
            ],
            bullets: [
              'Mršavljenje: TDEE minus 300 do 500 kalorija. Ciljajte gubitak od 0,5 do 1 posto tjelesne težine tjedno.',
              'Mišićni rast: TDEE plus 200 do 400 kalorija. Očekujte 1 do 2 kg mjesečno, ne sve mišići.',
              'Održavanje: jedite prema TDEE-u. Korisno nakon rezanja ili bulkiranja da se tijelo stabilizira.',
            ],
          },
          {
            heading: 'Uobičajene greške s kalorijama',
            paragraphs: [
              'Podcjenjivanje unosa najčešći je problem. Ljudi zaboravljaju ulje za kuhanje, grickalice, pića i veličine porcija. Čak i pogreška od 200 kalorija dnevno može poništiti deficit za mršavljenje.',
              'Druga greška je prečesto mijenjanje kalorija. Odaberite broj, držite ga dva do tri tjedna, a zatim prilagodite prema rezultatima. Težina fluktuira iz dana u dan, pa dnevne promjene ne znače da su vaše kalorije pogrešne.',
            ],
          },
          {
            heading: 'Zašto je protein važniji nego što mislite',
            paragraphs: [
              'Bez obzira na to jeste li u deficitu, višku ili održavanju, protein je makronutrijent koji najizravnije utječe na vaš tjelesni sastav. Štiti mišiće tijekom deficita i podržava rast tijekom viška.',
              'Ciljajte na 1,6 do 2,2 grama po kilogramu tjelesne težine dnevno. Rasporedite ih na tri do pet obroka za najbolje rezultate. Ako ste u kalorijskom deficitu, održavanje visokog unosa proteina najučinkovitija je stvar koju možete napraviti za zaštitu mišićne mase.',
            ],
          },
        ],
        faq: [
          {
            question: 'Kako izračunati TDEE i koliko je točan?',
            answer:
              'Najčešća metoda je Mifflin-St Jeor formula za BMR pomnožena s faktorom aktivnosti. To je procjena, ne garancija — koristite je kao polaznu točku, pratite težinu i unos dva do tri tjedna i prilagodite prema stvarnim rezultatima.',
          },
          {
            question: 'Treba li mi manje kalorija na danima odmora?',
            answer:
              'Može, ali za većinu ljudi nije potrebno. Dosljedan dnevni cilj jednostavniji je i često ga je lakše pratiti od dnevnih prilagodbi.',
          },
          {
            question: 'Što ako se moja težina ne mijenja?',
            answer:
              'Ako je težina ista dva do tri tjedna dok točno pratite unos, vaša TDEE procjena možda je netočna. Prilagodite za 100 do 200 kalorija i pričekajte još dva tjedna prije sljedeće promjene.',
          },
          {
            question: 'Mijenja li kardio moj TDEE?',
            answer:
              'Da, ali manje nego što većina ljudi misli. Sat umjerenog kardija može sagorjeti 300 do 500 kalorija, što je lako nadoknaditi a da to ne primijetite. Nemojte koristiti vježbanje kao izgovor za znatno veći unos.',
          },
        ],
        ctaTitle: 'Prestanite pogađati, počnite pratiti',
        ctaDescription:
          'MyFitnessGoals vam pomaže planirati prehranu, pratiti treninge i kontrolirati kalorije i proteine svaki dan.',
        ctaPrimary: 'Počnite pratiti s MyFitnessGoals',
        ctaSecondary: 'Kontaktirajte nas',
      },
    },
  },
  {
    id: 'glp1-muscle-loss',
    slug: {
      en: 'ozempic-wegovy-weight-loss-muscle-loss-how-to-train',
      hr: 'ozempic-wegovy-mrsavljenje-gubitak-misica-kako-trenirati',
    },
    content: {
      en: {
        title: 'Ozempic, Wegovy, and Muscle Loss: How to Train While Losing Weight on GLP-1',
        description:
          'GLP-1 drugs like Ozempic and Wegovy accelerate fat loss but also risk muscle loss. Learn how to protect your muscle mass with training and nutrition.',
        excerpt:
          'Losing weight fast on GLP-1 medications is common. Losing muscle does not have to be. Here is what the research says about training and protein while on Ozempic or Wegovy.',
        category: 'Nutrition',
        readTime: '9 min read',
        publishedAt: '2026-04-16',
        updatedAt: '2026-04-16',
        keywords: [
          'Ozempic muscle loss',
          'Wegovy weight loss training',
          'GLP-1 and muscle',
          'how to train on Ozempic',
          'protein while on Wegovy',
          'weight loss injections fitness',
        ],
        alternateNames: [
          'Ozempic and exercise',
          'Wegovy muscle loss',
          'GLP-1 weight loss training',
          'semaglutide and fitness',
          'Mounjaro muscle preservation',
        ],
        intro: [
          'GLP-1 receptor agonists like Ozempic, Wegovy, and Mounjaro have changed the weight loss landscape. People are losing significant amounts of weight, and the results are visible.',
          'But there is a catch that does not get enough attention: a large portion of that weight can come from muscle, not just fat. If you are on or considering GLP-1 medication, understanding this risk — and what to do about it — matters.',
        ],
        sections: [
          {
            heading: 'Why GLP-1 drugs cause rapid weight loss',
            paragraphs: [
              'GLP-1 medications work by reducing appetite, slowing gastric emptying, and improving blood sugar control. The result is a significant calorie deficit without the same mental effort that traditional dieting requires.',
              'Clinical trials show 15 to 20 percent body weight loss over 12 to 18 months for many patients. That is substantial, but research also shows that 25 to 40 percent of the lost weight can be lean mass, including muscle, if nutrition and training are not addressed.',
            ],
          },
          {
            heading: 'The muscle loss problem nobody talks about',
            paragraphs: [
              'When you lose weight quickly, your body does not only burn fat. It breaks down tissue, and muscle is metabolically expensive tissue that the body is willing to let go of when calories are low and stimulation is absent.',
              'This matters because muscle drives your metabolism, supports joint health, improves insulin sensitivity, and protects against age-related decline. Losing muscle while losing fat often leads to a softer appearance, lower energy, and a higher risk of regaining weight.',
            ],
            bullets: [
              'Rapid weight loss without resistance training = more muscle loss.',
              'Low protein intake accelerates muscle breakdown during GLP-1 treatment.',
              'Muscle loss reduces your metabolic rate, making it harder to maintain weight loss long-term.',
            ],
          },
          {
            heading: 'How to train while on GLP-1 medication',
            paragraphs: [
              'Resistance training is non-negotiable if you want to preserve muscle during GLP-1 treatment. Two to three full-body sessions per week using compound movements is the minimum effective dose.',
              'You do not need to train like a bodybuilder. Squats, deadlifts, rows, presses, and lunges performed with moderate to heavy effort send the signal your body needs to hold onto muscle despite the calorie deficit.',
            ],
            bullets: [
              'Train each major muscle group two to three times per week.',
              'Use weights that challenge you in the 6 to 15 rep range.',
              'Progressive overload matters: aim to lift a little more or do a few more reps over time.',
              'Cardio is fine for health, but it does not replace resistance training for muscle preservation.',
            ],
          },
          {
            heading: 'Nutrition strategies to protect muscle',
            paragraphs: [
              'Protein is your most important nutrient on GLP-1. Because these drugs suppress appetite, many people undereat protein without realizing it. Aim for 1.5 to 2.2 grams per kilogram of your target body weight per day.',
              'Spreading protein across meals is especially important when appetite is low. Three to four smaller protein-rich meals are easier to manage than two large ones when you do not feel hungry.',
            ],
            bullets: [
              'Prioritize protein at every meal: eggs, Greek yogurt, lean meat, fish, whey protein.',
              'Track your intake for at least the first few weeks to ensure you are hitting protein targets.',
              'Do not rely on feeling hungry as a signal to eat — the medication suppresses that signal on purpose.',
            ],
          },
          {
            heading: 'What to expect and when to adjust',
            paragraphs: [
              'Weight loss on GLP-1 is fastest in the first few months and then slows down. That is normal. During the fast phase, muscle loss risk is highest because the deficit is largest.',
              'As your weight stabilizes, the focus should shift from weight loss to body recomposition — maintaining or building muscle while keeping fat low. This is where consistent training and adequate protein pay off the most.',
            ],
          },
        ],
        faq: [
          {
            question: 'Will I definitely lose muscle on Ozempic or Wegovy?',
            answer:
              'Not if you resistance train and eat enough protein. Research shows that combining GLP-1 medication with strength training and adequate protein significantly reduces muscle loss.',
          },
          {
            question: 'Can I build muscle while on GLP-1 drugs?',
            answer:
              'It is harder during a calorie deficit, but possible — especially for beginners or those returning to training after a break. Focus on progressive overload and high protein intake.',
          },
          {
            question: 'Should I take protein supplements on GLP-1?',
            answer:
              'Protein supplements like whey can be very helpful because they are easy to consume when appetite is low. A protein shake takes less effort than a full meal but still provides the nutrients your muscles need.',
          },
        ],
        ctaTitle: 'Train smart, lose fat, keep muscle',
        ctaDescription:
          'MyFitnessGoals helps you track workouts, log protein, and stay consistent with the training and nutrition that protect your muscle while losing weight.',
        ctaPrimary: 'Start training with MyFitnessGoals',
        ctaSecondary: 'Contact the team',
      },
      hr: {
        title: 'Ozempic, Wegovy i gubitak mišića: kako trenirati tijekom mršavljenja na GLP-1',
        description:
          'GLP-1 lijekovi poput Ozempica i Wegovyja ubrzavaju mršavljenje, ali nose rizik od gubitka mišića. Saznajte kako zaštititi mišićnu masu treningom i prehranom.',
        excerpt:
          'Brzo mršavljenje na GLP-1 lijekovima je uobičajeno. Gubitak mišića ne mora biti. Evo što kaže istraživanje o treningu i proteinima dok koristite Ozempic ili Wegovy.',
        category: 'Prehrana',
        readTime: '9 min čitanja',
        publishedAt: '2026-04-16',
        updatedAt: '2026-04-16',
        keywords: [
          'Ozempic gubitak mišića',
          'Wegovy mršavljenje trening',
          'GLP-1 i mišići',
          'kako trenirati na Ozempicu',
          'proteini dok koristite Wegovy',
          'injekcije za mršavljenje fitness',
        ],
        alternateNames: [
          'Ozempic trening',
          'Wegovy gubitak mišića',
          'GLP-1 i fitness',
          'Mounjaro očuvanje mišića',
          'semaglutid i trening',
        ],
        intro: [
          'GLP-1 agonisti receptora poput Ozempica, Wegovyja i Mounjara promijenili su svijet mršavljenja. Ljudi gube značajnu količinu kilograma i rezultati su vidljivi.',
          'Ali postoji problem o kojem se ne govori dovoljno: velik dio te težine može doći od mišića, ne samo od masti. Ako koristite ili razmatrate GLP-1 terapiju, važno je razumjeti taj rizik — i što možete učiniti.',
        ],
        sections: [
          {
            heading: 'Zašto GLP-1 lijekovi uzrokuju brzo mršavljenje',
            paragraphs: [
              'GLP-1 lijekovi djeluju smanjenjem apetita, usporavanjem pražnjenja želuca i poboljšanjem kontrole šećera u krvi. Rezultat je značajni kalorijski deficit bez istog mentalnog napora koji tradicionalna dijeta zahtijeva.',
              'Klinička ispitivanja pokazuju gubitak od 15 do 20 posto tjelesne težine u 12 do 18 mjeseci za mnoge pacijente. To je značajno, ali istraživanja također pokazuju da 25 do 40 posto izgubljenog može biti mišićna masa ako se prehrana i trening ne prilagode.',
            ],
          },
          {
            heading: 'Problem gubitka mišića o kojem se ne govori',
            paragraphs: [
              'Kada brzo gubite težinu, vaše tijelo ne sagorijeva samo masti. Rastavlja tkivo, a mišići su metabolically skupo tkivo koje je tijelo spremno izgubiti kada su kalorije niske i nema podražaja.',
              'To je važno jer mišići pokreću vaš metabolizam, podržavaju zdravlje zglobova, poboljšavaju osjetljivost na inzulin i štite od starenja. Gubitak mišića dok gubite masti često dovodi do mekšeg izgleda, manje energije i većeg rizika od vraćanja kilograma.',
            ],
            bullets: [
              'Brzi gubitak težine bez treninga otpora = više gubitka mišića.',
              'Nizak unos proteina ubrzava razgradnju mišića tijekom GLP-1 terapije.',
              'Gubitak mišića smanjuje vaš metabolizam, otežavajući održavanje rezultata dugoročno.',
            ],
          },
          {
            heading: 'Kako trenirati na GLP-1 lijekovima',
            paragraphs: [
              'Trening s opterećenjem je neophodan ako želite sačuvati mišiće tijekom GLP-1 terapije. Dva do tri full-body treninga tjedno s višezglobnim vježbama je minimum.',
              'Ne trebate trenirati kao profesionalni bodybuilder. Čučnje, mrtva dizanja, veslanja, potisci i iskoraci s umjerenim do teškim opterećenjem šalju signal koji vaše tijelo treba da zadrži mišiće unatoč deficitu.',
            ],
            bullets: [
              'Trenirajte svaku glavnu mišićnu skupinu dva do tri puta tjedno.',
              'Koristite utege koji vas izazivaju u rasponu od 6 do 15 ponavljanja.',
              'Progresivno preopterećenje je bitno: ciljajte dizati malo više ili napraviti koji ponavljanje više.',
              'Kardio je dobar za zdravlje, ali ne zamjenjuje trening s opterećenjem za očuvanje mišića.',
            ],
          },
          {
            heading: 'Prehrambene strategije za zaštitu mišića',
            paragraphs: [
              'Protein je vaš najvažniji nutrijent na GLP-1. Budući da ti lijekovi smanjuju apetit, mnogi ljudi jedu manje proteina nego što misle. Ciljajte na 1,5 do 2,2 grama po kilogramu ciljane tjelesne težine dnevno.',
              'Raspodjela proteina po obrocima posebno je važna kada je apetit nizak. Tri do četiri manja obroka bogata proteinima lakše su za upravljati nego dva velika kad niste gladni.',
            ],
            bullets: [
              'Prioritet proteinu u svakom obroku: jaja, grčki jogurt, nemasno meso, riba, whey protein.',
              'Pratite unos barem prvih nekoliko tjedana da osigurate dovoljan unos proteina.',
              'Nemojte se oslanjati na osjećaj gladi kao signal za jelo — lijek ga smanjuje namjerno.',
            ],
          },
          {
            heading: 'Što očekivati i kada prilagoditi',
            paragraphs: [
              'Mršavljenje na GLP-1 je najbrže u prva tri mjeseca, a zatim se usporava. To je normalno. Tijekom brze faze rizik od gubitka mišića je najveći jer je deficit najveći.',
              'Kada se težina stabilizira, fokus se treba premjestiti s mršavljenja na rekompoziciju — održavanje ili izgradnju mišića uz nizak udio masti. Tu dosljedan trening i dovoljno proteina daju najviše rezultata.',
            ],
          },
        ],
        faq: [
          {
            question: 'Hoću li sigurno izgubiti mišiće na Ozempicu, Wegovyju ili Mounjaru?',
            answer:
              'Ne ako trenirate s opterećenjem i jedete dovoljno proteina. Istraživanja pokazuju da kombinacija GLP-1 lijekova (semaglutid i tirzepatid) s treningom snage i dovoljnim unosom proteina značajno smanjuje gubitak mišića tijekom mršavljenja.',
          },
          {
            question: 'Mogu li izgraditi mišiće dok koristim GLP-1 lijekove?',
            answer:
              'Teže je u kalorijskom deficitu, ali moguće — posebno za početnike ili one koji se vraćaju treningu nakon stanke. Fokusirajte se na progresivno preopterećenje i visok unos proteina.',
          },
          {
            question: 'Trebam li suplemente proteina na GLP-1?',
            answer:
              'Proteinski suplementi poput wheya mogu biti vrlo korisni jer se lako konzumiraju kad je apetit nizak. Proteinski shake zahtijeva manje napora od punog obroka, a ipak pruža hranjive tvari koje vaši mišići trebaju.',
          },
        ],
        ctaTitle: 'Trenirajte pametno, gubite masti, zadržite mišiće',
        ctaDescription:
          'MyFitnessGoals vam pomaže pratiti treninge, bilježiti proteine i ostati dosljedan s treningom i prehranom koji štite vaše mišiće dok gubite težinu.',
        ctaPrimary: 'Počnite trenirati s MyFitnessGoals',
        ctaSecondary: 'Kontaktirajte nas',
      },
    },
  },
  {
    id: 'walking-pad-weight-loss',
    slug: {
      en: 'walking-pad-weight-loss-results-desk-treadmill-guide',
      hr: 'walking-pad-mrsavljenje-rezultati-vodic',
    },
    content: {
      en: {
        title: 'Walking Pad Weight Loss Results: Can a Desk Treadmill Actually Help?',
        description:
          'Walking pads are everywhere right now. Learn whether a walking pad can really support weight loss, how many calories it burns, and how to use one without wasting money.',
        excerpt:
          'The walking pad trend is easy to click on because it promises fat loss without a full workout. Here is what it can and cannot do.',
        category: 'Fat Loss',
        readTime: '8 min read',
        publishedAt: '2026-04-23',
        updatedAt: '2026-04-23',
        keywords: [
          'walking pad weight loss',
          'walking pad results',
          'desk treadmill weight loss',
          'walking pad calories burned',
          'walking pad before and after',
        ],
        alternateNames: [
          'desk treadmill',
          'under desk treadmill',
          'walking treadmill calories burned',
          'walking pad for weight loss',
          'office treadmill desk',
        ],
        intro: [
          'Walking pads have become one of the biggest low-effort fitness trends because they fit a modern problem: many people sit all day and do not want another exhausting routine.',
          'That makes the promise attractive. Walk while answering emails, taking calls, or watching Netflix, and still move more than you normally would. The real question is whether that convenience translates into meaningful results.',
        ],
        sections: [
          {
            heading: 'Why walking pads are trending',
            paragraphs: [
              'The appeal is simple: low impact, small footprint, and a much lower mental barrier than changing clothes for a gym session. For busy people, that matters more than the perfect training protocol.',
              'Walking is also familiar. People who feel intimidated by intense cardio or heavy lifting are far more likely to try a walking pad than a complex home gym setup.',
            ],
            bullets: [
              'It fits remote work and small apartments.',
              'It makes extra movement easier to stack into the day.',
              'It feels realistic for beginners, heavier individuals, and people returning to exercise.',
            ],
          },
          {
            heading: 'Can a walking pad help with weight loss?',
            paragraphs: [
              'Yes, but indirectly. A walking pad does not have special fat-loss magic. It helps because it raises your daily activity, which can increase calorie burn without the recovery cost of hard cardio.',
              'That is especially useful for people whose biggest issue is low daily movement. If you spend most of the day sitting, adding even 20 to 45 minutes of extra walking can meaningfully improve your energy expenditure over a full week.',
            ],
            bullets: [
              'Use it to increase daily activity, not to replace nutrition habits.',
              'Think in weekly consistency, not one big calorie-burn session.',
              'The best results usually come from combining walking with basic strength training and adequate protein.',
            ],
          },
          {
            heading: 'What results are realistic?',
            paragraphs: [
              'Realistic walking pad results look boring on paper, which is exactly why they work. Better step count, less time fully sedentary, easier appetite control for some people, and a small but repeatable increase in calorie burn.',
              'If you expect a walking pad alone to overcome frequent overeating, poor sleep, and no resistance training, you will be disappointed. If you use it as a behavior tool to make movement automatic, it can be excellent.',
            ],
            bullets: [
              'Aim for 20 to 60 minutes most days rather than chasing extreme sessions.',
              'Use an easy pace during work and a brisker pace when you can focus.',
              'Track body weight trends, waist measurements, and weekly adherence instead of relying on one workout summary.',
            ],
          },
          {
            heading: 'Best way to use a walking pad',
            paragraphs: [
              'Start with a pace that does not ruin your work quality or posture. For most people, the sweet spot is easy walking during low-focus tasks and separate brisk blocks when they want a stronger cardio effect.',
              'Treat the walking pad like a friction remover, not your entire fitness plan. It should make movement more available, not give you permission to skip every other health habit.',
            ],
            bullets: [
              'Begin with 10 to 15 minutes after meals or between meetings.',
              'Progress by adding frequency first, then duration, then pace.',
              'Keep one or two daily anchors such as a morning walk block or post-lunch walk.',
            ],
          },
          {
            heading: 'Should you buy one?',
            paragraphs: [
              'A walking pad makes sense if weather, schedule, safety, or apartment living regularly stop you from walking outside. It also makes sense if you know convenience is the main reason you are inactive.',
              'If you already walk outside daily and just want a flashy gadget, it may not add much. The best fitness tool is the one that solves your actual bottleneck.',
            ],
          },
        ],
        faq: [
          {
            question: 'How long should I use a walking pad each day?',
            answer:
              'For most people, 20 to 45 minutes per day is a strong starting point. More can help, but consistency matters more than chasing perfect numbers.',
          },
          {
            question: 'Is a walking pad enough exercise on its own?',
            answer:
              'It is a great movement tool, but not a complete plan. Add some strength training if you want better body composition, muscle retention, and long-term health.',
          },
          {
            question: 'Does walking on a pad burn a lot of calories?',
            answer:
              'It can add a useful amount, but not a dramatic one. The value comes from doing it often with low fatigue, not from one huge calorie number.',
          },
        ],
        ctaTitle: 'Make daily movement easier to repeat',
        ctaDescription:
          'Use MyFitnessGoals to track walking sessions, strength workouts, and weekly consistency instead of guessing whether your routine is working.',
        ctaPrimary: 'Explore MyFitnessGoals',
        ctaSecondary: 'Contact the team',
      },
      hr: {
        title: 'Walking pad i mršavljenje: može li traka za hodanje za stol stvarno pomoći?',
        description:
          'Walking pad je posvuda. Saznajte može li stvarno pomoći kod mršavljenja, koliko kalorija troši i kako ga koristiti bez bacanja novca.',
        excerpt:
          'Trend walking pada lako privlači klikove jer obećava mršavljenje bez klasičnog treninga. Evo što stvarno može, a što ne može napraviti.',
        category: 'Mršavljenje',
        readTime: '8 min čitanja',
        publishedAt: '2026-04-23',
        updatedAt: '2026-04-23',
        keywords: [
          'walking pad mršavljenje',
          'walking pad rezultati',
          'traka za hodanje za stol',
          'walking pad kalorije',
          'walking pad iskustva',
        ],
        alternateNames: [
          'traka za hodanje i mršavljenje',
          'stolna traka za hodanje',
          'hodalica za mršavljenje',
          'walking pad za stol',
          'traka za hodanje kalorije',
        ],
        intro: [
          'Walking pad postao je jedan od najvećih fitness trendova s niskom barijerom ulaska jer pogađa moderan problem: mnogi ljudi sjede cijeli dan i ne žele još jednu iscrpljujuću rutinu.',
          'Zato obećanje zvuči privlačno. Hodaš dok odgovaraš na mailove, razgovaraš ili gledaš seriju i svejedno se krećeš više nego inače. Pravo pitanje je pretvara li se ta praktičnost u stvarne rezultate.',
        ],
        sections: [
          {
            heading: 'Zašto je walking pad toliko popularan',
            paragraphs: [
              'Privlačnost je jednostavna: mali udar na zglobove, malo prostora i puno niža mentalna prepreka nego presvlačenje za teretanu. Za zaposlene ljude to je važnije od savršenog trening protokola.',
              'Hodanje je također poznato i sigurno. Ljudi koje plaše intenzivan kardio ili utezi puno će lakše probati walking pad nego složen kućni gym setup.',
            ],
            bullets: [
              'Odgovara radu od kuće i manjim stanovima.',
              'Olakšava ubacivanje dodatnog kretanja u dan.',
              'Realno je rješenje za početnike, osobe s viškom kilograma i one koji se vraćaju aktivnosti.',
            ],
          },
          {
            heading: 'Može li walking pad pomoći kod mršavljenja?',
            paragraphs: [
              'Može, ali ne izravno. Walking pad nema posebnu magiju za topljenje masti. Pomaže zato što povećava dnevnu aktivnost i tako može povećati potrošnju kalorija bez velikog umora kao kod teškog kardija.',
              'To je posebno korisno ljudima čiji je glavni problem prenisko dnevno kretanje. Ako većinu dana sjedite, dodatnih 20 do 45 minuta hodanja može kroz cijeli tjedan napraviti mjerljivu razliku.',
            ],
            bullets: [
              'Koristite ga za povećanje dnevnog kretanja, ne kao zamjenu za prehrambene navike.',
              'Razmišljajte tjedno i dugoročno, ne kroz jedan veliki trening.',
              'Najbolji rezultati obično dolaze kada se hodanje spoji s osnovnim treningom snage i dovoljnim unosom proteina.',
            ],
          },
          {
            heading: 'Kakvi su realni rezultati?',
            paragraphs: [
              'Realni rezultati walking pada na papiru zvuče dosadno, a upravo zato djeluju. Više koraka, manje vremena potpuno sjedilački, nekima lakša kontrola apetita i mali, ali ponovljiv rast potrošnje kalorija.',
              'Ako očekujete da će walking pad sam riješiti prejedanje, loš san i potpuni izostanak treninga snage, razočarat ćete se. Ako ga koristite kao alat za ponašanje koji čini kretanje automatskim, može biti odličan.',
            ],
            bullets: [
              'Ciljajte 20 do 60 minuta većinu dana umjesto ekstremnih sesija.',
              'Koristite lagani tempo tijekom rada, a brži hod kada se možete fokusirati.',
              'Pratite trend tjelesne težine, opseg struka i tjednu dosljednost umjesto jednog trening sažetka.',
            ],
          },
          {
            heading: 'Kako ga koristiti na najbolji način',
            paragraphs: [
              'Krenite tempom koji ne kvari kvalitetu rada ni držanje. Većini ljudi najbolje odgovara lagani hod tijekom zadataka nižeg fokusa i odvojeni brži blokovi kada žele jači kardio efekt.',
              'Gledajte na walking pad kao na alat koji smanjuje trenje, a ne kao na cijeli fitness plan. Treba olakšati kretanje, a ne dati izgovor za preskakanje svih drugih navika.',
            ],
            bullets: [
              'Počnite s 10 do 15 minuta nakon obroka ili između sastanaka.',
              'Napredujte prvo kroz učestalost, zatim trajanje, pa tek onda tempo.',
              'Zadržite jedan ili dva dnevna sidra poput jutarnjeg hodanja ili bloka nakon ručka.',
            ],
          },
          {
            heading: 'Isplati li se kupiti ga?',
            paragraphs: [
              'Walking pad ima smisla ako vam vrijeme, raspored, sigurnost ili život u stanu redovito otežavaju hodanje vani. Ima smisla i ako znate da je praktičnost glavni razlog zašto ste neaktivni.',
              'Ako već svakodnevno hodate vani i samo želite još jedan gadget, možda neće donijeti puno. Najbolji fitness alat je onaj koji rješava vaš stvarni usko grlo.',
            ],
          },
        ],
        faq: [
          {
            question: 'Koliko dugo trebam koristiti traku za hodanje svaki dan?',
            answer:
              'Za većinu ljudi 20 do 45 minuta dnevno je vrlo dobar početak na traci za hodanje, bilo stolnoj bilo klasičnoj. Više može pomoći, ali dosljednost je važnija od savršenog broja minuta.',
          },
          {
            question: 'Je li walking pad dovoljan kao jedina aktivnost?',
            answer:
              'Odličan je alat za više kretanja, ali nije kompletan plan. Dodajte i trening snage ako želite bolji tjelesni sastav, očuvanje mišića i dugoročno zdravlje.',
          },
          {
            question: 'Troši li walking pad puno kalorija?',
            answer:
              'Može dodati korisnu količinu, ali ne dramatičnu. Vrijednost je u tome što ga možete raditi često uz malo umora, a ne u jednom velikom broju kalorija.',
          },
        ],
        ctaTitle: 'Učinite dnevno kretanje lakšim za ponavljati',
        ctaDescription:
          'Koristite MyFitnessGoals za praćenje hodanja, treninga snage i tjedne dosljednosti umjesto nagađanja funkcionira li vaša rutina.',
        ctaPrimary: 'Istražite MyFitnessGoals',
        ctaSecondary: 'Kontaktirajte tim',
      },
    },
  },
  {
    id: 'creatine-for-women',
    slug: {
      en: 'creatine-for-women-benefits-dosage-weight-gain-myths',
      hr: 'kreatin-za-zene-prednosti-doziranje-mitovi-o-debljanju',
    },
    content: {
      en: {
        title: 'Creatine for Women: Benefits, Dosage, Weight Gain Myths, and Who Should Skip It',
        description:
          'Creatine for women is trending hard, but most articles are either hype or fear. Here is a practical guide to benefits, dosage, side effects, and common myths.',
        excerpt:
          'Searches for creatine for women keep growing because more women want strength, energy, and better body composition without bad supplement advice.',
        category: 'Supplements',
        readTime: '9 min read',
        publishedAt: '2026-04-22',
        updatedAt: '2026-04-22',
        keywords: [
          'creatine for women',
          'should women take creatine',
          'creatine benefits for women',
          'does creatine make women gain weight',
          'creatine dosage for women',
        ],
        alternateNames: [
          'creatine and women weight gain',
          'creatine for female muscle gain',
          'does creatine cause weight gain in women',
          'creatine for women bloating',
          'weight gain with creatine women',
        ],
        intro: [
          'Creatine used to be framed like a supplement only serious male lifters cared about. That is one reason so many women ignored it for years.',
          'Now the conversation has shifted. More women are lifting, training for performance, and caring about muscle, recovery, and healthy aging. That has made creatine one of the hottest supplement topics online.',
        ],
        sections: [
          {
            heading: 'Why creatine for women is trending now',
            paragraphs: [
              'Part of the trend is cultural. Women are increasingly training for strength, performance, and longevity instead of just trying to burn calories.',
              'Part of it is educational. Once you strip away the gym-bro noise, creatine is actually one of the simplest and most researched supplements available.',
            ],
            bullets: [
              'It supports high-quality training rather than promising a quick fix.',
              'It fits goals like strength, muscle retention, and recovery.',
              'It is relevant to women who lift, sprint, do HIIT, or want to age with more muscle and function.',
            ],
          },
          {
            heading: 'What benefits can women realistically expect?',
            paragraphs: [
              'Creatine can support better performance in short, intense efforts and may help you maintain higher training quality over time. In practice, that can mean better reps, better repeat efforts, and more productive sessions.',
              'It is not a fat burner and it is not a hormone hack. The value is that better training quality can support strength, lean mass, and long-term body composition when the basics are already in place.',
            ],
            bullets: [
              'Useful for strength training, intervals, and repeated efforts.',
              'Can help support lean mass alongside resistance training.',
              'May be especially attractive for women focused on performance and healthy aging.',
            ],
          },
          {
            heading: 'Does creatine make women gain weight?',
            paragraphs: [
              'Sometimes it causes a small increase in scale weight at the start, but that does not mean body fat gain. Creatine can increase water stored inside muscle tissue, which is different from looking softer or gaining fat.',
              'This is the myth that scares off the most people. If you only look at the scale for one week and ignore gym performance, recovery, and body measurements, you can misread what is happening.',
            ],
            bullets: [
              'Small early scale changes are usually water in muscle, not fat.',
              'Judge progress using strength, measurements, photos, and how you feel in training.',
              'If your goal is better body composition, resistance training still matters far more than the supplement itself.',
            ],
          },
          {
            heading: 'Best dosage and how to take it',
            paragraphs: [
              'For most women, 3 to 5 grams of creatine monohydrate per day is enough. You do not need a fancy pink formula or a complicated stack.',
              'A loading phase is optional, not mandatory. Many people do better with the boring version: one daily dose, taken consistently with any meal or after training.',
            ],
            bullets: [
              'Choose creatine monohydrate first.',
              'Take 3 to 5 grams daily.',
              'Timing is less important than consistency.',
              'You do not need to cycle it on and off in most cases.',
            ],
          },
          {
            heading: 'Who should be more cautious?',
            paragraphs: [
              'Healthy adults generally tolerate creatine well, but supplements are not for everyone. If you have kidney disease, are pregnant, breastfeeding, or managing a medical condition, talk to a qualified clinician before starting.',
              'The safest approach is still the least glamorous one: buy a simple product, use a standard dose, and keep expectations realistic.',
            ],
          },
        ],
        faq: [
          {
            question: 'Should women take creatine even if they are not bodybuilders?',
            answer:
              'Yes, many recreationally active women can benefit if they do strength training, HIIT, sprint work, or other intense exercise. It is not just for bodybuilders.',
          },
          {
            question: 'Do I need a loading phase?',
            answer:
              'No. A loading phase can saturate stores faster, but daily use of 3 to 5 grams works well for most people without extra complexity.',
          },
          {
            question: 'Will creatine make me look bulky?',
            answer:
              'No supplement instantly makes someone bulky. Significant muscle gain still requires proper training, sufficient food, and time.',
          },
        ],
        ctaTitle: 'Track whether your routine is actually improving',
        ctaDescription:
          'Use MyFitnessGoals to log your lifts, monitor progress, and see whether better training habits are delivering better results.',
        ctaPrimary: 'View features',
        ctaSecondary: 'Read more articles',
      },
      hr: {
        title: 'Kreatin za žene: prednosti, doziranje, mitovi o debljanju i tko treba biti oprezan',
        description:
          'Kreatin za žene trenutačno je veliki trend, ali većina članaka je ili hype ili strah. Ovo je praktičan vodič za prednosti, doziranje, nuspojave i najčešće mitove.',
        excerpt:
          'Pretrage za kreatin za žene rastu jer sve više žena želi snagu, energiju i bolji tjelesni sastav bez loših savjeta o suplementima.',
        category: 'Suplementi',
        readTime: '9 min čitanja',
        publishedAt: '2026-04-22',
        updatedAt: '2026-04-22',
        keywords: [
          'kreatin za žene',
          'trebaju li žene uzimati kreatin',
          'prednosti kreatina za žene',
          'deblja li kreatin žene',
          'doziranje kreatina za žene',
        ],
        alternateNames: [
          'kreatin za žene mitovi',
          'doziranje kreatina za žene',
          'deblja li kreatin žene iskustva',
          'kreatin žene iskustva',
          'kreatin žene rezultati',
        ],
        intro: [
          'Kreatin se godinama prikazivao kao suplement koji zanima samo ozbiljne muškarce u teretani. Zato su ga mnoge žene jednostavno ignorirale.',
          'Sada se razgovor promijenio. Sve više žena trenira za snagu, izvedbu i dugoročno zdravlje, a manje samo za potrošnju kalorija. To je kreatin pretvorilo u jednu od najtraženijih tema u fitnessu.',
        ],
        sections: [
          {
            heading: 'Zašto je kreatin za žene sada toliko popularan',
            paragraphs: [
              'Dio trenda je kulturološki. Sve više žena trenira za snagu, izvedbu i dugovječnost umjesto samo za sagorijevanje kalorija.',
              'Drugi dio je edukacija. Kad maknete gym-bro šum, kreatin je zapravo jedan od najjednostavnijih i najbolje istraženih dodataka prehrani.',
            ],
            bullets: [
              'Podržava kvalitetan trening umjesto da obećava brzi prečac.',
              'Odgovara ciljevima poput snage, očuvanja mišića i oporavka.',
              'Relevantan je ženama koje dižu utege, rade intervale, sprintaju ili žele zdravije stariti uz više mišića i funkcionalnosti.',
            ],
          },
          {
            heading: 'Koje koristi žene mogu realno očekivati?',
            paragraphs: [
              'Kreatin može podržati bolju izvedbu u kratkim, intenzivnim naporima i pomoći vam da kroz vrijeme održite višu kvalitetu treninga. U praksi to može značiti bolje serije, bolje ponovljene napore i produktivnije treninge.',
              'Nije fat burner i nije hormonski trik. Vrijednost je u tome što bolja kvaliteta treninga može podržati snagu, mišićnu masu i dugoročno bolji tjelesni sastav kada su osnove već posložene.',
            ],
            bullets: [
              'Korisno za trening snage, intervale i ponovljene napore.',
              'Može pomoći očuvanju i izgradnji mišićne mase uz trening s opterećenjem.',
              'Posebno je zanimljiv ženama fokusiranima na izvedbu i zdravo starenje.',
            ],
          },
          {
            heading: 'Deblja li kreatin žene?',
            paragraphs: [
              'Ponekad na početku uzrokuje mali rast tjelesne težine na vagi, ali to ne znači rast masnog tkiva. Kreatin može povećati količinu vode pohranjene unutar mišića, što nije isto što i povećanje masti.',
              'To je mit koji najčešće odbije ljude. Ako gledate samo vagu jedan tjedan i ignorirate izvedbu, oporavak i mjere tijela, lako je pogrešno protumačiti što se događa.',
            ],
            bullets: [
              'Mali početni pomak na vagi najčešće je voda u mišiću, ne mast.',
              'Napredak procjenjujte kroz snagu, mjere, fotografije i osjećaj na treningu.',
              'Ako vam je cilj bolji tjelesni sastav, trening snage je i dalje puno važniji od samog suplementa.',
            ],
          },
          {
            heading: 'Najbolje doziranje i kako ga uzimati',
            paragraphs: [
              'Za većinu žena dovoljno je 3 do 5 grama kreatin monohidrata dnevno. Ne treba vam fancy rozi proizvod ni kompliciran stack.',
              'Loading faza je opcionalna, ne obavezna. Mnogima je najbolja dosadna verzija: jedna dnevna doza, dosljedno uz obrok ili nakon treninga.',
            ],
            bullets: [
              'Prvo birajte kreatin monohidrat.',
              'Uzimajte 3 do 5 grama dnevno.',
              'Vrijeme uzimanja manje je važno od dosljednosti.',
              'U većini slučajeva nije ga potrebno ciklirati.',
            ],
          },
          {
            heading: 'Tko treba biti oprezniji?',
            paragraphs: [
              'Zdrave odrasle osobe uglavnom dobro podnose kreatin, ali suplementi nisu za svakoga. Ako imate bolest bubrega, trudni ste, dojite ili imate medicinsko stanje, razgovarajte sa stručnom osobom prije početka.',
              'Najsigurniji pristup i dalje je najmanje glamurozan: kupite jednostavan proizvod, koristite standardnu dozu i zadržite realna očekivanja.',
            ],
          },
        ],
        faq: [
          {
            question: 'Trebaju li žene uzimati kreatin i ako nisu bodybuilderice?',
            answer:
              'Da, mnoge rekreativno aktivne žene mogu imati koristi ako rade trening snage, HIIT, sprint ili druge intenzivne aktivnosti. Nije samo za bodybuilderice.',
          },
          {
            question: 'Treba li loading faza?',
            answer:
              'Ne. Loading faza može brže zasititi zalihe, ali dnevni unos od 3 do 5 grama odlično funkcionira za većinu ljudi bez dodatne komplikacije.',
          },
          {
            question: 'Hoće li me kreatin učiniti glomaznom?',
            answer:
              'Ne. Nijedan suplement vas ne učini glomaznima preko noći. Značajan rast mišića i dalje traži pravi trening, dovoljno hrane i vrijeme.',
          },
        ],
        ctaTitle: 'Pratite donosi li rutina stvarni napredak',
        ctaDescription:
          'Koristite MyFitnessGoals za bilježenje treninga, praćenje napretka i provjeru vode li bolje navike do boljih rezultata.',
        ctaPrimary: 'Pogledajte značajke',
        ctaSecondary: 'Pročitajte još članaka',
      },
    },
  },
  {
    id: 'hyrox-beginner-guide',
    slug: {
      en: 'hyrox-for-beginners-training-plan-mistakes-first-race',
      hr: 'hyrox-za-pocetnike-plan-treninga-greske-prva-utrka',
    },
    content: {
      en: {
        title:
          'HYROX for Beginners: How to Train, 8 Race Stations, and Mistakes Before Your First Event',
        description:
          'HYROX is one of the fastest-growing fitness race formats. Learn what HYROX is, how to train for your first event, and the mistakes beginners make most often.',
        excerpt:
          'HYROX is blowing up because it mixes running, gym work, and a clear race format. Here is the beginner version without the social-media nonsense.',
        category: 'Training',
        readTime: '9 min read',
        publishedAt: '2026-04-21',
        updatedAt: '2026-04-21',
        keywords: [
          'hyrox beginner',
          'what is hyrox',
          'hyrox training plan',
          'hyrox race stations',
          'hyrox first race tips',
        ],
        alternateNames: [
          'Hyrox stations',
          'Hyrox Open category',
          'Hyrox first race tips',
          'Hyrox training program',
          'Hyrox vs CrossFit',
        ],
        intro: [
          'HYROX has exploded because it gives gym-goers something many training styles do not: a standardized event that feels more accessible than elite CrossFit and more strength-oriented than a typical running race.',
          'That combination is perfect for content. People want to know what HYROX is, whether they are fit enough for it, and how to train without burning out before race day.',
        ],
        sections: [
          {
            heading: 'What HYROX actually is',
            paragraphs: [
              'HYROX is an indoor fitness race with a fixed format. You run 1 kilometer, complete one workout station, then repeat that pattern eight times.',
              'The exact structure is one reason it is growing fast. The race is standardized, which means people can compare times across events and train for something specific instead of guessing.',
            ],
            bullets: [
              '8 x 1 km runs.',
              '8 workout stations in a fixed order.',
              'A format that rewards both endurance and functional strength.',
            ],
          },
          {
            heading: 'The 8 race stations beginners should know',
            paragraphs: [
              'The race stations are simple enough to understand but hard enough to expose weak points fast. Most beginners underestimate how much the running affects each station and vice versa.',
            ],
            bullets: [
              'SkiErg',
              'Sled push',
              'Sled pull',
              'Burpee broad jumps',
              'RowErg',
              'Farmers carry',
              'Sandbag lunges',
              'Wall balls',
            ],
          },
          {
            heading: 'How to train for your first HYROX',
            paragraphs: [
              'Beginners do not need a hyper-advanced race prep plan. They need enough running durability, enough strength endurance, and enough specific practice to avoid a shock on event day.',
              'A good starting structure is three to five sessions per week with two runs, two hybrid or strength sessions, and one optional easy cardio or mobility day.',
            ],
            bullets: [
              'Build your running base first if your cardio is weak.',
              'Practice compromised running, meaning short runs after demanding gym work.',
              'Train wall balls, carries, sled work, and lunges before race week.',
              'Do not turn every session into a max-effort simulation.',
            ],
          },
          {
            heading: 'Most common beginner mistakes',
            paragraphs: [
              'The biggest mistake is training like the race is only functional fitness. HYROX punishes people who lift well but cannot run efficiently under fatigue.',
              'The second big mistake is doing too much race-specific intensity too early. That usually means sore calves, fried shoulders, and inconsistent training by week three.',
            ],
            bullets: [
              'Ignoring basic running volume.',
              'Underestimating wall balls and lunges.',
              'Going too hard in training too often.',
              'Wearing untested shoes on race day.',
              'Treating race simulations like the only workout that matters.',
            ],
          },
          {
            heading: 'Is HYROX good for average gym-goers?',
            paragraphs: [
              'Yes, if you respect the running and prepare gradually. The format is challenging, but it is far more accessible than many people assume because the movements are learnable and the event has multiple divisions.',
              'It is a terrible choice only if you jump in with zero preparation and assume general gym fitness automatically transfers. It does not.',
            ],
          },
        ],
        faq: [
          {
            question: 'Can beginners do HYROX?',
            answer:
              'Yes. Many first-timers enter the Open division. The smart approach is to build gradually and focus on finishing strong instead of chasing an aggressive time goal.',
          },
          {
            question: 'Do I need to be a strong runner first?',
            answer:
              'You do not need to be fast, but you do need enough running fitness to handle repeated 1 km efforts under fatigue. Running matters more than many gym-focused athletes expect.',
          },
          {
            question: 'How long should I train before my first HYROX?',
            answer:
              'That depends on your base, but most beginners benefit from at least 8 to 12 weeks of structured preparation.',
          },
        ],
        ctaTitle: 'Prepare with structure instead of guesswork',
        ctaDescription:
          'Use MyFitnessGoals to log runs, strength sessions, and HYROX-style workouts so you can build toward your first event with a real plan.',
        ctaPrimary: 'Start your training plan',
        ctaSecondary: 'Contact the team',
      },
      hr: {
        title: 'HYROX za početnike: kako trenirati, 8 stanica utrke i greške prije prvog eventa',
        description:
          'HYROX je jedan od najbrže rastućih fitness formata utrka. Saznajte što je HYROX, kako trenirati za prvi event i koje greške početnici najčešće rade.',
        excerpt:
          'HYROX eksplodira jer spaja trčanje, rad u gymu i jasan format utrke. Ovo je verzija za početnike bez besmislica sa društvenih mreža.',
        category: 'Trening',
        readTime: '9 min čitanja',
        publishedAt: '2026-04-21',
        updatedAt: '2026-04-21',
        keywords: [
          'hyrox početnici',
          'što je hyrox',
          'hyrox plan treninga',
          'hyrox stanice',
          'hyrox savjeti za prvu utrku',
        ],
        alternateNames: [
          'Hyrox stanice popis',
          'Hyrox Open kategorija',
          'Hyrox vrijeme početnici',
          'Hyrox priprema 12 tjedana',
          'Hyrox vs CrossFit',
        ],
        intro: [
          'HYROX je eksplodirao jer rekreativcima daje nešto što mnogi stilovi treninga ne daju: standardiziran event koji djeluje pristupačnije od elitnog CrossFita, a više usmjeren na snagu od klasične trkačke utrke.',
          'Ta kombinacija je savršena za sadržaj. Ljude zanima što je HYROX, jesu li dovoljno spremni i kako trenirati bez da se unište prije dana utrke.',
        ],
        sections: [
          {
            heading: 'Što je HYROX zapravo',
            paragraphs: [
              'HYROX je indoor fitness utrka s fiksnim formatom. Trčite 1 kilometar, odradite jednu radnu stanicu i taj obrazac ponovite osam puta.',
              'Upravo je ta struktura jedan od razloga zašto tako brzo raste. Utrka je standardizirana, pa ljudi mogu uspoređivati vremena između eventa i trenirati za nešto konkretno.',
            ],
            bullets: [
              '8 puta po 1 km trčanja.',
              '8 radnih stanica u fiksnom redoslijedu.',
              'Format koji traži i izdržljivost i funkcionalnu snagu.',
            ],
          },
          {
            heading: 'Osam stanica koje početnici trebaju znati',
            paragraphs: [
              'Stanice su dovoljno jednostavne za razumjeti, ali dovoljno zahtjevne da odmah razotkriju slabe točke. Većina početnika podcijeni koliko trčanje utječe na stanice i obrnuto.',
            ],
            bullets: [
              'SkiErg',
              'Sled push',
              'Sled pull',
              'Burpee broad jumps',
              'RowErg',
              'Farmers carry',
              'Sandbag lunges',
              'Wall balls',
            ],
          },
          {
            heading: 'Kako trenirati za prvi HYROX',
            paragraphs: [
              'Početnicima ne treba hiper-napredan plan pripreme. Treba im dovoljno trkačke baze, dovoljno snažne izdržljivosti i dovoljno specifične prakse da izbjegnu šok na dan eventa.',
              'Dobar početni okvir je tri do pet treninga tjedno: dva trčanja, dva hibridna ili strength treninga i jedan opcionalni lagani kardio ili mobilnost.',
            ],
            bullets: [
              'Ako vam je kardio slab, prvo gradite bazu trčanja.',
              'Vježbajte kompromitirano trčanje, odnosno kraće dionice nakon zahtjevnog rada u gymu.',
              'Trenirajte wall balls, nošenja, sled i iskorake prije zadnjeg tjedna.',
              'Nemojte svaki trening pretvarati u maksimalnu simulaciju utrke.',
            ],
          },
          {
            heading: 'Najčešće greške početnika',
            paragraphs: [
              'Najveća greška je trenirati kao da je utrka samo funkcionalni fitness. HYROX kažnjava ljude koji dobro dižu, ali ne mogu učinkovito trčati pod umorom.',
              'Druga velika greška je prerano raditi previše specifičnog intenziteta. To obično završi bolnim listovima, mrtvim ramenima i nedosljednim treninzima već u trećem tjednu.',
            ],
            bullets: [
              'Ignoriranje osnovnog volumena trčanja.',
              'Podcjenjivanje wall ballsa i iskoraka.',
              'Prečesto treniranje previsokim intenzitetom.',
              'Nošenje neisprobanih tenisica na dan utrke.',
              'Tretiranje simulacija utrke kao jedinog bitnog treninga.',
            ],
          },
          {
            heading: 'Je li HYROX dobar za prosječnog rekreativca?',
            paragraphs: [
              'Da, ako poštujete trčanje i pripremate se postupno. Format je zahtjevan, ali pristupačniji nego što mnogi misle jer su pokreti naučivi, a event ima više kategorija.',
              'Loš je izbor samo ako uskočite bez pripreme i pretpostavite da se opća gym forma automatski prenosi. Ne prenosi se.',
            ],
          },
        ],
        faq: [
          {
            question: 'Koje su 8 Hyrox stanica i mogu li početnici sve savladati?',
            answer:
              'HYROX uključuje 8 radnih stanica u fiksnom redoslijedu: SkiErg, sled push, sled pull, burpee broad jumps, RowErg, farmers carry, sandbag lunges i wall balls. Sve su naučivi pokreti — mnogi prvi put nastupaju u Open kategoriji. Pametan pristup je graditi postupno i fokusirati se na snažan finish, a ne na agresivno vrijeme.',
          },
          {
            question: 'Moram li prvo biti dobar trkač?',
            answer:
              'Ne morate biti brzi, ali trebate dovoljno trkačke spreme da podnesete ponovljene dionice od 1 km pod umorom. Trčanje je važnije nego što mnogi gym orijentirani ljudi očekuju.',
          },
          {
            question: 'Koliko dugo trebam trenirati prije prvog HYROX-a?',
            answer:
              'Ovisi o vašoj bazi, ali većina početnika ima koristi od barem 8 do 12 tjedana strukturirane pripreme.',
          },
        ],
        ctaTitle: 'Pripremajte se kroz strukturu, ne kroz nagađanje',
        ctaDescription:
          'Koristite MyFitnessGoals za praćenje trčanja, treninga snage i HYROX-stil treninga kako biste gradili prema prvom eventu uz stvaran plan.',
        ctaPrimary: 'Započnite svoj plan treninga',
        ctaSecondary: 'Kontaktirajte tim',
      },
    },
  },
  {
    id: 'strength-training-after-40',
    slug: {
      en: 'strength-training-after-40-why-lifting-weights-matters-more-than-cardio',
      hr: 'trening-snage-nakon-40-godina-zasto-su-utezi-vazniji-od-kardija',
    },
    content: {
      en: {
        title: 'Strength Training After 40: Why Lifting Weights Matters More Than Cardio',
        description:
          'After 40, muscle loss accelerates, metabolism slows, and injury risk rises. Strength training is the most effective way to stay lean, strong, and healthy.',
        excerpt:
          'Walking and jogging are great, but they will not stop age-related muscle loss. Here is why picking up weights after 40 is one of the best things you can do for your body.',
        category: 'Training',
        readTime: '8 min read',
        publishedAt: '2026-04-16',
        updatedAt: '2026-04-16',
        keywords: [
          'strength training after 40',
          'lifting weights over 40',
          'muscle loss after 40',
          'sarcopenia prevention',
          'best exercises after 40',
          'training program for older adults',
        ],
        alternateNames: [
          'lifting weights over 40',
          'strength training in your 40s',
          'sarcopenia prevention',
          'how to start lifting at 40',
          'weight training after 40',
        ],
        intro: [
          'Somewhere in your late thirties or early forties, things start to feel different. Recovery takes longer, joints get stiffer, and the weight you used to move easily now feels heavier.',
          'This is not just in your head. From around age 30, adults lose 3 to 8 percent of their muscle mass per decade. After 40, that rate accelerates — unless you do something about it. That something is strength training.',
        ],
        sections: [
          {
            heading: 'What happens to your body after 40',
            paragraphs: [
              'The medical term is sarcopenia — age-related muscle loss. It starts slowly but compounds over time. Less muscle means a slower metabolism, weaker bones, worse balance, and a higher risk of injury in everyday life.',
              'At the same time, your tendons become less elastic, your joints lose cartilage, and your nervous system gets slower at recruiting muscle fibers. These changes are real, but they are also highly responsive to the right type of training.',
            ],
          },
          {
            heading: 'Why cardio alone is not enough',
            paragraphs: [
              'Cardiovascular exercise is good for your heart, lungs, and calorie burn. But it does not stimulate muscle growth or preserve bone density the way resistance training does.',
              'Many people over 40 default to walking, cycling, or jogging because it feels safer. The problem is that without a strength stimulus, muscle loss continues even if you are active. You can be aerobically fit and still sarcopenic.',
            ],
            bullets: [
              'Cardio burns calories but does not signal your body to keep muscle.',
              'Walking is healthy but will not reverse sarcopenia.',
              'Running can actually accelerate muscle loss if not paired with resistance training.',
            ],
          },
          {
            heading: 'How to start strength training after 40',
            paragraphs: [
              'You do not need to become a powerlifter. Two to three sessions per week focused on compound movements is enough to see meaningful changes in strength, body composition, and energy levels.',
              'Start lighter than you think you need to. Your tendons and joints need time to adapt, even if your muscles feel ready. Focus on form for the first four to six weeks before adding significant weight.',
            ],
            bullets: [
              'Squats or leg press for lower body strength.',
              'Push-ups, dumbbell press, or chest press for pushing.',
              'Rows, pulldowns, or pull-ups for pulling.',
              'Hip hinges like deadlifts or Romanian deadlifts for posterior chain.',
              'Planks, carries, or anti-rotation work for core stability.',
            ],
          },
          {
            heading: 'Recovery and injury prevention',
            paragraphs: [
              'Recovery matters more after 40. You can still train hard, but you need to be smarter about how you distribute effort and rest. Sleep, nutrition, and stress management all become performance factors.',
              'Warm up before every session with five to ten minutes of light movement and dynamic stretching. It is not optional anymore — it is the difference between productive training and sitting out for six weeks with a strained muscle.',
            ],
            bullets: [
              'Allow 48 hours between sessions targeting the same muscle group.',
              'Sleep seven or more hours per night for optimal recovery.',
              'Eat 1.6 to 2.2 grams of protein per kilogram of body weight daily.',
              'If something hurts beyond normal muscle soreness, stop and assess before pushing through.',
            ],
          },
          {
            heading: 'Realistic expectations',
            paragraphs: [
              'You can absolutely build muscle and get stronger after 40. It may not happen as fast as it did at 25, but the gains are real and the health benefits extend far beyond aesthetics.',
              'Most people notice improved energy, better sleep, easier weight management, and less joint pain within the first six to eight weeks. Strength training is not about looking like you did at 20 — it is about functioning better than most people your age for decades to come.',
            ],
          },
        ],
        faq: [
          {
            question: 'Is it safe to start lifting weights at 40+?',
            answer:
              'Yes, and it is strongly recommended by major health organizations. Start with lighter weights, focus on form, and progress gradually. If you have existing health conditions, consult your doctor first.',
          },
          {
            question: 'How often should I lift after 40?',
            answer:
              'Two to three full-body sessions per week is ideal for most people. This frequency allows enough stimulus for adaptation while leaving room for recovery.',
          },
          {
            question: 'Can I still do cardio?',
            answer:
              'Absolutely. Cardio is great for heart health. The key message is to add strength training on top of it, not replace cardio entirely. A combination of both is the gold standard for health after 40.',
          },
          {
            question: 'Will I bulk up too much?',
            answer:
              'Building significant muscle mass requires years of dedicated training and eating in a surplus. Casual strength training two to three times per week will make you leaner, stronger, and more toned — not bulky.',
          },
        ],
        ctaTitle: 'Stronger at 40 than you were at 30',
        ctaDescription:
          'MyFitnessGoals makes it easy to follow a structured training plan, track your progress, and stay consistent with strength training that fits your life.',
        ctaPrimary: 'Start your training plan',
        ctaSecondary: 'Contact the team',
      },
      hr: {
        title: 'Trening snage nakon 40: zašto su utezi važniji od kardija',
        description:
          'Nakon 40. godine gubitak mišića se ubrzava, metabolizam usporava i raste rizik od ozljeda. Trening snage najučinkovitiji je način da ostanete mršavi, snažni i zdravi.',
        excerpt:
          'Hodanje i trčanje su super, ali neće zaustaviti gubitak mišića povezan s dobi. Evo zašto dizanje utega nakon 40. jedan je od najboljih poteza za vaše tijelo.',
        category: 'Trening',
        readTime: '8 min čitanja',
        publishedAt: '2026-04-16',
        updatedAt: '2026-04-16',
        keywords: [
          'trening snage nakon 40',
          'dizanje utega preko 40',
          'gubitak mišića nakon 40',
          'prevencija sarkopenije',
          'najbolje vježbe nakon 40',
          'trening za starije osobe',
        ],
        alternateNames: [
          'dizanje utega preko 40',
          'trening snage za žene preko 40',
          'sarkopenija prevencija',
          'kako početi s utezima nakon 40',
          'najbolje vježbe preko 40 godina',
        ],
        intro: [
          'Negdje u kasnim tridesetima ili ranim četrdesetima, stvari se počinju osjećati drugačije. Oporavak traje duže, zglobovi su krutiji, a težina koju ste nekad lako podizali sada je teža.',
          'To nije samo u vašoj glavi. Od oko 30. godine odrasli gube 3 do 8 posto mišićne mase po desetljeću. Nakon 40. taj se gubitak ubrzava — osim ako ne napravite nešto po tom pitanju. To nešto je trening snage.',
        ],
        sections: [
          {
            heading: 'Što se događa s vašim tijelom nakon 40',
            paragraphs: [
              'Medicinski naziv je sarkopenija — gubitak mišića povezan s dobi. Počinje polako, ali se s vremenom nakuplja. Manje mišića znači sporiji metabolizam, slabije kosti, lošiji balans i veći rizik od ozljeda u svakodnevnom životu.',
              'Istovremeno, vaše tetive postaju manje elastične, zglobovi gube hrskavicu, a živčani sustav sporije regrutira mišićna vlakna. Te su promjene stvarne, ali su i vrlo osjetljive na pravu vrstu treninga.',
            ],
          },
          {
            heading: 'Zašto kardio sam nije dovoljan',
            paragraphs: [
              'Kardiovaskularna vježba je dobra za srce, pluća i sagorijevanje kalorija. Ali ne potiče rast mišića niti čuva gustoću kostiju onako kako to radi trening s opterećenjem.',
              'Mnogi ljudi nakon 40. se okrenu hodanju, biciklizmu ili trčanju jer se osjeća sigurnije. Problem je što bez podražaja snage, gubitak mišića nastavlja se čak i ako ste aktivni. Možete biti aerobno fit i dalje imati sarkopeniju.',
            ],
            bullets: [
              'Kardio sagorijeva kalorije, ali ne šalje tijelu signal da zadrži mišiće.',
              'Hodanje je zdravo, ali neće preokrenuti sarkopeniju.',
              'Trčanje može čak ubrzati gubitak mišića ako nije upareno s treningom snage.',
            ],
          },
          {
            heading: 'Kako započeti trening snage nakon 40',
            paragraphs: [
              'Ne trebate postati dizač utega. Dva do tri treninga tjedno fokusirana na višezglobne pokrete dovoljna su za značajne promjene u snazi, tjelesnom sastavu i razini energije.',
              'Krenite lakše nego što mislite da treba. Vaše tetive i zglobovi trebaju vrijeme za prilagodbu, čak i ako se mišići osjećaju spremno. Fokusirajte se na tehniku prvih četiri do šest tjedana prije nego dodate značajnu težinu.',
            ],
            bullets: [
              'Čučnjeve ili leg press za snagu donjeg tijela.',
              'Sklekovi, dumbbell potisak ili bench press za potiskivanje.',
              'Veslanje, lat pulldown ili zgibovi za povlačenje.',
              'Hip hinge poput mrtvog dizanja ili rumunjskog mrtvog dizanja za stražnji lanac.',
              'Plank, nošenje utega ili vježbe anti-rotacije za stabilnost jezgre.',
            ],
          },
          {
            heading: 'Oporavak i prevencija ozljeda',
            paragraphs: [
              'Oporavak je važniji nakon 40. Možete i dalje trenirati intenzivno, ali morate biti pametniji u raspodjeli napora i odmora. San, prehrana i upravljanje stresom postaju čimbenici uspjeha.',
              'Zagrijte se prije svakog treninga s pet do deset minuta laganog kretanja i dinamičkog istezanja. To više nije opcionalno — to je razlika između produktivnog treninga i šest tjedana mjesta na klupi s istegnutim mišićem.',
            ],
            bullets: [
              'Ostavite 48 sati između treninga koji ciljaju istu mišićnu skupinu.',
              'Spavajte sedam ili više sati noću za optimalan oporavak.',
              'Jedite 1,6 do 2,2 grama proteina po kilogramu tjelesne težine dnevno.',
              'Ako nešto boli više od normalne mišićne upale, zaustavite se i procijenite prije nego nastavite.',
            ],
          },
          {
            heading: 'Realna očekivanja',
            paragraphs: [
              'Apsolutno možete izgraditi mišiće i postati jači nakon 40. Možda neće ići jednako brzo kao s 25, ali napredak je stvaran, a zdravstvene dobrobiti idu daleko izvan izgleda.',
              'Većina ljudi primijeti više energije, bolji san, lakše održavanje težine i manje bolova u zglobovima unutar prvih šest do osam tjedana. Trening snage nije o tome da izgledate kao s 20 — radi se o tome da funkcionirate bolje od većine ljudi vaše dobi desetljećima unaprijed.',
            ],
          },
        ],
        faq: [
          {
            question: 'Je li sigurno početi dizati utege s 40+?',
            answer:
              'Da, i to preporučuju sve veće zdravstvene organizacije. Krenite s lakšim utezima, fokusirajte se na tehniku i napredujte postupno. Ako imate postojeće zdravstvene probleme, prvo se posavjetujte s liječnikom.',
          },
          {
            question: 'Koliko često trebam dizati utege nakon 40?',
            answer:
              'Dva do tri full-body treninga tjedno idealni su za većinu ljudi. Ta učestalost daje dovoljno podražaja za napredak, a ostavlja prostor za oporavak.',
          },
          {
            question: 'Mogu li i dalje raditi kardio?',
            answer:
              'Naravno. Kardio je odličan za zdravlje srca. Ključna poruka je dodati trening snage uz njega, ne zamijeniti kardio u potpunosti. Kombinacija oba je zlatni standard za zdravlje nakon 40.',
          },
          {
            question: 'Hoću li se previše nabildati?',
            answer:
              'Izgradnja značajne mišićne mase zahtijeva godine posvećenog treninga i prehrane u višku. Klubni trening snage dva do tri puta tjedno učinit će vas mršavijima, jačima i zategnutijima — ne prevelikima.',
          },
        ],
        ctaTitle: 'Jači s 40 nego što ste bili s 30',
        ctaDescription:
          'MyFitnessGoals olakšava praćenje strukturiranog plana treninga, bilježenje napretka i održavanje dosljednosti s treningom snage koji odgovara vašem životnom stilu.',
        ctaPrimary: 'Započnite svoj plan treninga',
        ctaSecondary: 'Kontaktirajte nas',
      },
    },
  },
  {
    id: 'fiskalizacija-trainer-guide-2026',
    slug: {
      en: 'tax-compliance-for-personal-trainer-invoicing',
      hr: 'fiskalizacija-2-0-vodic-za-osobne-trenere',
    },
    content: {
      en: {
        title:
          'Tax Compliance and Invoicing for Personal Trainers: A Country-by-Country Reality Check',
        description:
          'Self-employed personal trainers face country-specific tax and invoicing rules. Here is a practical overview of what coaches need to know about compliant client billing in 2026, including the EU shift toward mandatory e-invoicing.',
        excerpt:
          'Self-employed trainers in different countries face different invoicing rules. Here is a practical guide to staying compliant when billing your training clients.',
        category: 'Business',
        readTime: '9 min read',
        publishedAt: '2026-05-27',
        updatedAt: '2026-05-27',
        keywords: [
          'personal trainer tax compliance',
          'invoicing for fitness coaches',
          'self-employed trainer taxes',
          'e-invoicing trainer',
          'EU e-invoicing 2026',
        ],
        alternateNames: [
          'self-employed personal trainer taxes',
          'invoicing software for coaches',
          'e-invoicing for fitness trainers',
          'tax rules for personal trainers',
        ],
        intro: [
          'Most personal trainers eventually run their practice as a self-employed business — sole proprietor, LLC, or limited company depending on the country. That triggers tax and invoicing requirements that are easy to ignore until the first audit or the first compliance deadline lands.',
          'This guide is a practical reality check for self-employed coaches: what client invoicing actually involves, what is changing in 2026 (especially across the EU), and how to set up systems so compliance does not eat into your training time.',
        ],
        sections: [
          {
            heading: 'The big picture: invoicing is becoming digital and mandatory',
            paragraphs: [
              'For decades, "invoicing" for self-employed trainers was a PDF emailed to a client and a spreadsheet kept on the side. That model is being phased out almost everywhere — driven by tax authorities that want real-time visibility into transactions and by EU directives that mandate e-invoicing across member states.',
              'The trajectory is clear: by the end of the decade, most European countries will require some form of structured electronic invoice exchange for B2B and increasingly for B2C. Coaches who set up proper systems now will be ahead of compliance; those who do not will spend a stressful quarter catching up in 2026 or 2027.',
            ],
            bullets: [
              'EU member states are rolling out mandatory e-invoicing schemes on staggered timelines.',
              'Tax authorities increasingly require real-time reporting of invoices, not just annual filing.',
              'Cash-only or "casual" invoicing exposes self-employed trainers to growing penalties.',
            ],
          },
          {
            heading: 'What invoicing compliance actually involves for trainers',
            paragraphs: [
              'In most jurisdictions, a compliant invoice issued by a self-employed trainer to a client includes: trainer business details, client details, a clear description of the service rendered, the date and period, the amount, and applicable tax breakdown. Invoice numbering usually has to follow a consistent sequence required by local regulations.',
              'Increasingly, invoices also need to be registered in real time with the tax authority via an approved intermediary — particularly in the EU. That is what distinguishes "old" invoicing (PDF email and hope) from "new" invoicing (system reports the invoice to the tax authority at the moment of issue).',
            ],
            bullets: [
              'Required fields: trainer details, client details, service description, dates, amounts, tax breakdown, invoice number.',
              'Sequential numbering with no gaps.',
              'Retention: invoices must usually be kept for many years (commonly 7–11) even after a client stops training.',
              'Real-time reporting where required by local law.',
            ],
          },
          {
            heading: 'Country-by-country examples',
            paragraphs: [
              'Local rules vary considerably. A handful of representative examples to give you the shape:',
            ],
            bullets: [
              'Croatia: Fiskalizacija 2.0 effective January 1, 2026 — all invoices to consumers, including bank-transfer payments, must be fiscalised via an approved intermediary. Applies to sole proprietors, paušalists (flat-tax simplified self-employed), and limited companies.',
              'Italy: Fatturazione Elettronica has been mandatory for years; all B2B and most B2C invoices flow through the SDI exchange system.',
              'France: Phased rollout of e-invoicing through 2026–2027 for all B2B transactions.',
              'United States: No federal e-invoicing mandate, but self-employed trainers issue 1099 forms and must track income for federal and state tax purposes. Many states have additional sales-tax obligations on certain services.',
              'United Kingdom: Making Tax Digital extending to self-employed traders; quarterly digital reporting becoming standard.',
            ],
          },
          {
            heading: 'Practical setup for self-employed trainers',
            paragraphs: [
              'Whatever country you operate in, the practical setup looks similar:',
              'First, register your business in the appropriate form for your jurisdiction (sole proprietor, LLC, paušalist, etc.) and obtain the tax identifiers your local authority requires. Second, choose an invoicing system that can output invoices in the format your local tax rules require — increasingly that means structured XML/UBL rather than just PDF. Third, link your invoicing to your client and session records so each invoice is automatically tied to who, what, and when.',
              'The biggest practical win is connecting invoicing to your coaching workflow. If your invoicing tool lives in a separate program from your client list, every new invoice becomes a re-typing exercise. If they share a system, invoicing is a one-click step at the end of a session.',
            ],
          },
          {
            heading: 'Common mistakes to avoid',
            paragraphs: ['Mistakes that quietly cause problems down the line:'],
            bullets: [
              'Leaving compliance setup until the deadline. New rules are easier to phase in over months than to scramble for in a final week.',
              'Choosing invoicing software that does not integrate with the rest of your coaching practice — leads to duplicated data entry and inconsistent records.',
              'Treating invoicing as a monthly batch task instead of an at-the-time-of-service step. Memory is unreliable; records based on memory will not match reality.',
              'Ignoring retention rules. Past invoices are part of your tax record long after a client has stopped training.',
            ],
          },
        ],
        faq: [
          {
            question: 'Do I really need formal invoicing as a self-employed personal trainer?',
            answer:
              'In most countries, yes. Even if you accept cash, you generally need to issue and retain compliant invoices for tax purposes. The exact format depends on your jurisdiction.',
          },
          {
            question: 'How long do I need to keep past invoices?',
            answer:
              'Retention rules vary by country, but seven to eleven years is common for self-employed business records. Check your local tax authority for the exact requirement in your jurisdiction.',
          },
          {
            question: 'Is e-invoicing required everywhere?',
            answer:
              'Not yet — but it is the direction the EU and many other regions are moving in. Italy, France, Croatia, Poland, Spain, and others have introduced or are introducing mandatory e-invoicing schemes on different timelines through 2025–2027.',
          },
          {
            question: 'Can I just use a generic invoicing app?',
            answer:
              'For simple cases yes, but generic invoicing apps usually do not connect to your client and session records — meaning you re-enter client details for every invoice. A purpose-built coaching platform with invoicing integrated reduces administrative time considerably.',
          },
          {
            question: 'What happens if I do not comply with local invoicing rules?',
            answer:
              'Penalties vary by jurisdiction, ranging from small fines to substantial financial penalties for repeated non-compliance. The bigger long-term risk is an audit that uncovers years of irregular records.',
          },
          {
            question: 'Do I need a separate accountant for invoicing compliance?',
            answer:
              'Many self-employed trainers manage invoicing themselves once they have a system in place, but a local tax professional is a good investment for setup and annual filing — especially if your jurisdiction has complex rules or has just introduced changes.',
          },
          {
            question: 'Are online coaching sessions invoiced differently from in-person sessions?',
            answer:
              'Generally no — the service is the service, regardless of delivery method. However, cross-border online coaching can introduce additional considerations (e.g., where the service is deemed to be provided for VAT purposes). Confirm with a local tax professional if you coach clients in different countries.',
          },
        ],
        ctaTitle: 'Run your coaching business with invoicing built in',
        ctaDescription:
          'MyFitnessGoals is building client invoicing directly into the trainer dashboard, so billing stays connected to the same record where you manage clients, routines, and progress.',
        ctaPrimary: 'See MyFitnessGoals for trainers',
        ctaSecondary: 'Contact the team',
      },
      hr: {
        title: 'Fiskalizacija 2.0 za osobne trenere: vodič za 2026.',
        description:
          'Od 1. siječnja 2026. svi osobni treneri u Hrvatskoj — obrti, paušalisti i trgovačka društva — moraju fiskalizirati račune krajnjim potrošačima. Evo što se mijenja, tko je obveznik i kako se uskladiti bez panike.',
        excerpt:
          'Fiskalizacija 2.0 vrijedi od 1. siječnja 2026. Ako naplaćujete klijentima usluge osobnog treniranja u Hrvatskoj, ovo je praktičan vodič za usklađenje.',
        category: 'Posao i savjeti',
        readTime: '10 min čitanja',
        publishedAt: '2026-05-27',
        updatedAt: '2026-05-27',
        keywords: [
          'fiskalizacija 2.0',
          'fiskalizacija osobni trener',
          'paušalni obrt fiskalizacija',
          'e-Račun trener',
          'fiskalni računi osobni trener',
        ],
        alternateNames: [
          'Fiskalizacija osobnih trenera',
          'Fiskalizacija paušalist 2026',
          'e-Račun za trenere',
          'Fiskalizacija obrtnik trener',
          'Pravila fiskalizacije od 1.1.2026',
        ],
        intro: [
          'Od 1. siječnja 2026. obveznici fiskalizacije u Hrvatskoj moraju fiskalizirati sve račune koje izdaju krajnjim potrošačima — uključujući one plaćene preko transakcijskog računa. Za osobne trenere koji posluju kao obrtnici, paušalisti ili kroz d.o.o./j.d.o.o., to je velika promjena u svakodnevnom radu.',
          'Većini trenera nije jasno što to konkretno znači u praksi, koje korake moraju poduzeti i do kada. Ovaj vodič slaže to u realan plan — bez panike, bez nepotrebnog šuma i s fokusom na ono što vam treba do roka.',
        ],
        sections: [
          {
            heading: 'Što je Fiskalizacija 2.0?',
            paragraphs: [
              'Fiskalizacija 2.0 je proširenje hrvatskog sustava fiskalizacije računa koje stupa na snagu 1. siječnja 2026. Najvažnija promjena: obveza fiskalizacije sada uključuje i račune plaćene transakcijskim (bezgotovinskim) putem — bankovni prijenosi i kartice — ne samo gotovinske transakcije kao do sada.',
              'Pravna osnova je Zakon o izmjenama i dopunama Zakona o fiskalizaciji, koji obvezuje sve obveznike fiskalizacije da svaki račun prema krajnjem potrošaču registriraju u sustavu Porezne uprave u trenutku izdavanja.',
            ],
            bullets: [
              'Vrijedi od 1. siječnja 2026.',
              'Obuhvaća sve načine plaćanja — gotovina, kartica, bankovni prijenos.',
              'Odnosi se na sve obveznike fiskalizacije, uključujući paušaliste.',
            ],
          },
          {
            heading: 'Tko je obveznik fiskalizacije?',
            paragraphs: [
              'Praktički svaki osobni trener koji legalno naplaćuje usluge u Hrvatskoj. Konkretno:',
            ],
            bullets: [
              'Obrtnici ("klasični" obrt) — obveznici su fiskalizacije bez iznimke.',
              'Paušalisti (obrt paušalnog oporezivanja) — od 1.1.2026. također obveznici, što je velika promjena u odnosu na prijašnji režim.',
              'Trgovačka društva (d.o.o., j.d.o.o.) — obveznici.',
              'Iznimke postoje samo za specifične statuse (npr. sportaši izvan poslovnog okvira); savjet poreznog stručnjaka je obavezan ako niste sigurni u koju kategoriju spadate.',
            ],
          },
          {
            heading: 'Što morate napraviti do 1. siječnja 2026.',
            paragraphs: [
              'Praktični popis koraka koje svaki trener-obveznik mora odraditi prije roka:',
            ],
            bullets: [
              'Pribavite fiskalizacijski certifikat (FINA CIS).',
              'Odaberite informacijskog posrednika za razmjenu e-Računa.',
              'Donesite interni akt o fiskalizaciji koji opisuje kako vaš posao izdaje i čuva fiskalne račune.',
              'Postavite tehničku infrastrukturu — aplikaciju ili softver koji generira fiskalne podatke u traženom obliku.',
              'Uskladite svoju evidenciju klijenata, usluga i naplata tako da svaki izdani račun ima sve obvezne podatke.',
            ],
          },
          {
            heading: 'Što se mijenja za paušaliste konkretno?',
            paragraphs: [
              'Paušalisti su do sada često izbjegavali tehničku stranu fiskalizacije jer su poslovali u jednostavnijem režimu. Od 2026. taj prečac više ne postoji.',
              'U praksi to znači da svaki račun koji izdate klijentu — bez obzira na to plaća li gotovinom, karticom ili transakcijskim računom — mora proći kroz sustav fiskalizacije Porezne uprave prije nego što ga predate klijentu. Stara praksa "evidentiram u svojoj tablici" više nije dovoljna.',
              'Najveća kazna za neusklađenost je do 26.540 EUR za poslovni subjekt i do 2.650 EUR za odgovornu osobu. To je dovoljno da se prelazak isplati napraviti pravilno i na vrijeme.',
            ],
          },
          {
            heading: 'Kako fiskalizacija utječe na svakodnevni rad osobnog trenera?',
            paragraphs: [
              'Najveća promjena nije u tome koliko morate raditi — nego u tome što morate snimati za svaki račun. Svaki račun sada mora sadržavati: pravilne podatke klijenta, opis usluge, datum i razdoblje, iznos i poreznu razgradnju te jedinstveni identifikator fiskalizacije.',
              'Ako koristite sustav koji već povezuje klijente, sesije i naplate (umjesto da podatke skupljate iz različitih izvora), proces je gotovo nevidljiv: kliknete "izdaj račun", sustav generira sve potrebne podatke i šalje ih posredniku, klijent dobiva fiskalizirani račun mailom u nekoliko sekundi.',
              'Ako koristite tablice, Word obrasce ili poseban program za račune koji ne razgovara s vašim sustavom klijenata, svaki novi račun postaje par minuta ručnog rada — što se za 20 do 40 klijenata mjesečno brzo nakuplja.',
            ],
          },
          {
            heading: 'Najčešće greške pri prelasku na Fiskalizaciju 2.0',
            paragraphs: [
              'Greške koje su uobičajene kod trenera koji se prvi put susreću s ovim promjenama:',
            ],
            bullets: [
              'Ostavljanje za zadnji trenutak. Pravila vrijede od 1.1.2026. — pripremu počnite najkasnije u jesen 2025., a idealno ranije.',
              'Korištenje alata koji ne razgovara s vašim sustavom klijenata. Tada svaki novi račun znači ponovno prepisivanje podataka — gubitak vremena svaki tjedan.',
              'Slabe evidencije računa. Ako računi nisu povezani s konkretnom sesijom ili paketom, kasnije je teško razjasniti tko je platio što kada klijent pita.',
              'Pogrešno tumačenje statusa paušalista. Paušalisti nisu izuzeti — to je možda najčešća zabluda među trenerima koji su do sada poslovali u tom režimu.',
              'Ignoriranje internog akta o fiskalizaciji. To je dokument koji morate imati prije početka primjene — ne kasnije.',
            ],
          },
        ],
        faq: [
          {
            question: 'Kada točno počinje Fiskalizacija 2.0?',
            answer:
              '1. siječnja 2026. Od tog datuma svi obveznici fiskalizacije moraju fiskalizirati sve račune krajnjim potrošačima, uključujući bankovne prijenose i kartice — ne samo gotovinu kao do sada.',
          },
          {
            question: 'Jesam li obveznik ako sam paušalist?',
            answer:
              'Da. Paušalisti su od 1.1.2026. obveznici fiskalizacije za sve račune izdane krajnjim potrošačima. Ranija praksa neformalne evidencije više nije usklađena s zakonom.',
          },
          {
            question: 'Trebam li poseban certifikat za fiskalizaciju?',
            answer:
              'Da. Potreban je fiskalizacijski certifikat (FINA CIS) i odabir informacijskog posrednika za e-Račun. To su standardni preduvjeti za svakog obveznika fiskalizacije, neovisno o aplikaciji koju koristite.',
          },
          {
            question: 'Što ako zakasnim s usklađenjem?',
            answer:
              'Kazne za nefiskalizirane račune kreću od 1.320 EUR do 26.540 EUR za poslovni subjekt, a odgovorna osoba može biti kažnjena do 2.650 EUR. Ne vrijedi riskirati — bolje je pripremiti se nekoliko mjeseci unaprijed.',
          },
          {
            question:
              'Mogu li koristiti isti sustav za upravljanje klijentima i izdavanje fiskalnih računa?',
            answer:
              'Tehnički da — i to je idealna opcija. Kada su vaši klijenti, sesije i računi u istom sustavu, fiskalizacija postaje korak od jednog klika umjesto paralelnog administrativnog procesa. MyFitnessGoals razvija integrirano trener→klijent fakturiranje povezano s vašom evidencijom klijenata upravo iz tog razloga.',
          },
          {
            question:
              'Što se događa ako prestanem biti aktivni trener — moram li i dalje čuvati račune?',
            answer:
              'Da. Porezni propisi traže čuvanje računovodstvene dokumentacije najmanje 11 godina, neovisno o trenutnom statusu obrta ili tvrtke.',
          },
          {
            question: 'Trebam li novog računovođu zbog Fiskalizacije 2.0?',
            answer:
              'Ne nužno, ali je dobra ideja provjeriti je li vaš trenutni računovođa upoznat s novim pravilima koja vrijede od 2026. Mnogi računovodstveni servisi pripremaju prilagodbe za svoje klijente; pitajte jesu li uključili Fiskalizaciju 2.0 u svoj plan.',
          },
          {
            question: 'Vrijedi li fiskalizacija i za online treninge?',
            answer:
              'Da. Fiskalizacija se odnosi na transakciju i izdavanje računa, ne na to gdje je usluga isporučena. Online sesija je usluga jednako kao i trening uživo, i mora biti popraćena fiskaliziranim računom.',
          },
        ],
        ctaTitle: 'Pripremite naplatu klijenata prije roka',
        ctaDescription:
          'MyFitnessGoals razvija integraciju fiskalnih računa povezanu s vašom evidencijom klijenata. Pripremite svoju trenersku praksu na promjene od 2026. i ostanite usklađeni bez paralelnih sustava.',
        ctaPrimary: 'Pogledajte MyFitnessGoals za trenere',
        ctaSecondary: 'Kontaktirajte tim',
      },
    },
  },
];

export const BLOG_POSTS_PER_PAGE = 6;

export type LocalizedBlogPost = Omit<BlogPost, 'slug' | 'content'> & {
  slug: string;
  content: BlogPostContent;
};

export function getBlogPosts(locale: Locale) {
  return [...blogPosts]
    .sort(
      (a, b) =>
        new Date(b.content[locale].publishedAt).getTime() -
        new Date(a.content[locale].publishedAt).getTime(),
    )
    .map(
      (post): LocalizedBlogPost => ({
        ...post,
        slug: post.slug[locale],
        content: post.content[locale],
      }),
    );
}

export function getBlogTotalPages(pageSize = BLOG_POSTS_PER_PAGE) {
  return Math.max(1, Math.ceil(blogPosts.length / pageSize));
}

export function getBlogPostBySlug(locale: Locale, slug: string) {
  return blogPosts.find((post) => post.slug[locale] === slug);
}

export function getBlogPostPath(locale: Locale, post: BlogPost) {
  return `${localePrefix(locale)}/blog/${post.slug[locale]}`;
}
