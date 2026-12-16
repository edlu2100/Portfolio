import type { Language } from '../context/LanguageContext'
import { translations } from '../i18n/translations'

export type WorkshopProjectKey = 'app' | 'ai' | 'shopify' | 'biglenz' | 'mountain' | 'monitoring' | 'portal'
export type WorkshopPin = WorkshopProjectKey | 'toolbox' | 'ideas' | 'contact'

type ProjectSource = {
  id: number
  title: string
  summary: string
  description: string
  tags: string[]
  images: string[]
  live?: string
  liveLabel?: string
  github?: string
  featuresHeading?: string
  features?: { title: string; detail: string }[]
  roleHeading?: string
  roleDescription?: string
  architectureHeading?: string
  architectureDescription?: string
  challengesHeading?: string
  challenges?: string[]
}

type ExperienceSource = { company: string; role: string; year: string; startDate: string; description: string; fullDescription?: string; tags: string[] }

export type WorkshopProject = {
  key: WorkshopProjectKey
  title: string
  company?: string
  role?: string
  category: string
  year?: string
  highlight?: string
  summary: string
  description: string
  contribution?: string
  tags: string[]
  images: string[]
  href?: string
  hrefLabel?: string
  features?: { title: string; detail: string }[]
  sections?: { title: string; paragraphs?: string[]; bullets?: string[] }[]
}

type LocalText = {
  projectLabels: Record<WorkshopPin, string>
  introBody: [string, string]
  allProjects: string
  overview: string
  firstPerson: string
  startWalking: string
  stopWalking: string
  chooseObject: string
  back: string
  projects: Record<WorkshopProjectKey, { title: string; category: string; year?: string; highlight?: string; company?: string; role?: string; contribution?: string }>
  toolboxTitle: string
  toolboxIntro: string
  skills: { title: string; items: string[] }[]
  ideasTitle: string
  ideasIntro: string
  ideas: { title: string; body: string[] }[]
  contactTitle: string
  contactBody: [string, string]
  availability: string
  location: string
  downloadCv: string
  email: string
  linkedin: string
  github: string
  projectDetails: string
  illustrative: string
}

const localText: Record<Language, LocalText> = {
  en: {
    projectLabels: { app: 'Mobile app', ai: 'AI reporting', shopify: 'Shopify integration', biglenz: 'Shopify · BigLenz', mountain: 'The mountain', monitoring: 'Website monitoring', portal: 'I-Portalen', toolbox: 'My toolbox', ideas: "What's next?", contact: 'Contact' },
    introBody: [
      "I've always enjoyed figuring out how things work. Whether it's preparing a pair of racing skis, understanding a business process or building software, I tend to approach things the same way: get curious, experiment and make it better.",
      "Here's a collection of things I've built, both professionally and in my own time.",
    ],
    allProjects: 'View all projects', overview: 'Workshop overview',
    firstPerson: 'First-person view', startWalking: 'Start walking', stopWalking: 'Stop walking',
    chooseObject: 'Select a paper on the table to open its project.', back: 'Back to workshop',
    projects: {
      app: { title: 'I-sektionen App', category: 'Mobile development · Product development', year: '2026', company: 'I-sektionen · Linköping University', highlight: 'Live on the App Store', contribution: 'I initiated the project and have developed the app voluntarily alongside my studies. My work spans the mobile app, API integrations, authentication and a substantial part of the backend.' },
      ai: { title: 'AI-Powered Portfolio Reporting', category: 'Artificial intelligence · Private equity · Automation', year: 'Summer 2026', company: 'Nordic Capital', role: 'Forward Deployed AI Engineer Intern', highlight: 'Four weeks → hours or a day · estimate based on development testing', contribution: 'I worked in a two-person development team across both frontend and backend. My work included source previews, tracing extracted information to its origin, reviewing generated output and contributing to presentation generation.' },
      shopify: { title: 'Bringing Product Configuration to Shopify', category: 'SaaS · E-commerce · Product development', company: 'Skymaker AB', role: 'Software Developer', highlight: 'Independently developed and launched', contribution: 'I developed a Shopify integration that connects DynaMaker product configuration with Shopify storefronts.' },
      biglenz: { title: 'Shopify Store for BigLenz', category: 'E-commerce · Freelance development', year: 'Nov–Dec 2025', company: 'Freelance', role: 'Shopify Developer & E-commerce Consultant', highlight: 'Built and launched', contribution: 'I built and launched a tailored Shopify store for BigLenz, with a focus on its design and structure.' },
      mountain: { title: 'Building My Own Mountain', category: 'Creative development · Interactive 3D', year: '2026', highlight: "You're standing inside it.", contribution: 'I designed and developed this interactive portfolio to connect my background in alpine skiing with my software projects and professional experience.' },
      monitoring: { title: 'Automated Website Monitoring System', category: 'Automation · Web development · Monitoring', year: '2024', company: 'The Generation', highlight: 'Illustrative monitoring data', contribution: 'I developed functionality for automated website checks and structured reporting of issues that need attention.' },
      portal: { title: 'I-Portalen', category: 'Web development · Student engagement', year: '2024–2026', company: 'I-sektionen · Linköping University', contribution: 'I have contributed to the continued development of the portal frontend, with a focus on reusable structure, user experience and collaboration around content management.' },
    },
    toolboxTitle: 'My toolbox',
    toolboxIntro: "These are some of the technologies and tools I've worked with across university projects, professional roles and things I've built in my own time.",
    skills: [
      { title: 'Programming', items: ['TypeScript', 'JavaScript', 'Python', 'PHP', 'C#', 'SQL', 'HTML', 'CSS'] },
      { title: 'Frontend & mobile', items: ['React.js', 'React Native', 'Vue.js', 'jQuery', 'Tailwind', 'NativeWind', 'Expo'] },
      { title: 'Backend & platforms', items: ['Node.js', 'Laravel', 'ASP.NET', '.NET', 'Strapi', 'REST APIs'] },
      { title: 'AI & automation', items: ['Large language models', 'AI agents', 'OCR', 'MCP', 'Document processing', 'Human-in-the-loop workflows'] },
      { title: 'Business & digital products', items: ['Shopify', 'DynaMaker', 'Odoo', 'WordPress', 'Excel'] },
      { title: 'Beyond the code', items: ['Product development', 'Technical consulting', 'Stakeholder communication', 'Project coordination', 'Team leadership', 'Business process analysis'] },
    ],
    ideasTitle: "What's next?",
    ideasIntro: 'Most of my projects start with a question. Why does this take so long? Could this be simpler? What would happen if we built it differently? These are some of the areas I am curious about.',
    ideas: [
      { title: 'AI in everyday business processes', body: ["I'm interested in how AI can support everyday business operations, particularly purchasing, customer service, accounting and information management.", 'How can we automate repetitive work while keeping people in control of important decisions?'] },
      { title: 'Building better business systems', body: ["I'm exploring how existing ERP systems, integrations and AI can be combined to simplify workflows and make business information more accessible."] },
      { title: 'From an idea to a product', body: ["I enjoy identifying a problem, understanding the people experiencing it and building something they can use.", "In the future, I'd like to take greater responsibility for the whole journey, from the first customer conversation to developing and growing a business."] },
      { title: 'Technology meets business', body: ["I studied Industrial Engineering and Management after web development because I wanted to understand more of the decisions surrounding technology.", "I'm particularly interested in product development, entrepreneurship, technical consulting and the commercial opportunities created by emerging technologies."] },
    ],
    contactTitle: "Let's build something.",
    contactBody: ["I'm studying Industrial Engineering and Management at Linköping University, with an expected graduation in 2029.", "I'm interested in internships, part-time opportunities and projects where I can combine software development, AI and business. I'd love to hear from you, whether you have a role in mind or simply want to discuss an idea."],
    availability: 'Open to opportunities · Summer 2027', location: 'Linköping, Sweden', downloadCv: 'Download CV', email: 'Send an email', linkedin: 'LinkedIn', github: 'GitHub', projectDetails: 'Project details', illustrative: 'Illustrative interface · synthetic data',
  },
  sv: {
    projectLabels: { app: 'Mobilapp', ai: 'AI-rapportering', shopify: 'Shopify-integration', biglenz: 'Shopify · BigLenz', mountain: 'Berget', monitoring: 'Webbplatsövervakning', portal: 'I-Portalen', toolbox: 'Min verktygslåda', ideas: 'Vad händer härnäst?', contact: 'Kontakt' },
    introBody: [
      'Jag har alltid tyckt om att förstå hur saker fungerar. Oavsett om det handlar om att förbereda ett par tävlingsskidor, förstå en affärsprocess eller bygga mjukvara brukar jag göra på samma sätt: bli nyfiken, testa och försöka göra det bättre.',
      'Här finns ett urval av saker jag har byggt, både i jobbet och på fritiden.',
    ],
    allProjects: 'Visa alla projekt', overview: 'Verkstadsöversikt',
    firstPerson: 'Förstapersonsvy', startWalking: 'Börja gå', stopWalking: 'Sluta gå',
    chooseObject: 'Välj ett papper på bordet för att öppna projektet.', back: 'Tillbaka till verkstaden',
    projects: {
      app: { title: 'I-sektionens app', category: 'Mobilutveckling · Produktutveckling', year: '2026', company: 'I-sektionen · Linköpings universitet', highlight: 'Publicerad på App Store', contribution: 'Jag tog initiativ till projektet och har utvecklat appen ideellt vid sidan av studierna. Arbetet omfattar mobilappen, API-integrationer, autentisering och en stor del av backend.' },
      ai: { title: 'AI-baserad portföljrapportering', category: 'Artificiell intelligens · Private equity · Automatisering', year: 'Sommaren 2026', company: 'Nordic Capital', role: 'Forward Deployed AI Engineer Intern', highlight: 'Fyra veckor → timmar eller en dag · uppskattning utifrån utvecklingstester', contribution: 'Jag arbetade i ett utvecklingsteam på två personer med både frontend och backend. Mitt arbete omfattade förhandsvisning av källor, spårning av extraherad information till ursprunget, granskning av genererat innehåll och bidrag till presentationsflödet.' },
      shopify: { title: 'Produktkonfigurering i Shopify', category: 'SaaS · E-handel · Produktutveckling', company: 'Skymaker AB', role: 'Systemutvecklare', highlight: 'Självständigt utvecklad och lanserad', contribution: 'Jag utvecklade en Shopify-integration som kopplar DynaMakers produktkonfigurering till Shopify-butiker.' },
      biglenz: { title: 'Shopify-butik för BigLenz', category: 'E-handel · Frilansutveckling', year: 'Nov–dec 2025', company: 'Frilans', role: 'Shopify-utvecklare och e-handelskonsult', highlight: 'Byggd och lanserad', contribution: 'Jag byggde och lanserade en anpassad Shopify-butik för BigLenz med fokus på design och struktur.' },
      mountain: { title: 'Att bygga mitt eget berg', category: 'Kreativ utveckling · Interaktiv 3D', year: '2026', highlight: 'Du står mitt i det.', contribution: 'Jag designade och utvecklade den här interaktiva portfolion för att förena min bakgrund inom alpint med mina mjukvaruprojekt och yrkeserfarenheter.' },
      monitoring: { title: 'Automatiserad webbplatsövervakning', category: 'Automatisering · Webbutveckling · Övervakning', year: '2024', company: 'The Generation', highlight: 'Illustrativa övervakningsdata', contribution: 'Jag utvecklade funktionalitet för automatiska webbplatskontroller och samlad rapportering av problem som behöver åtgärdas.' },
      portal: { title: 'I-Portalen', category: 'Webbutveckling · Studentengagemang', year: '2024–2026', company: 'I-sektionen · Linköpings universitet', contribution: 'Jag har bidragit till den fortsatta utvecklingen av portalens frontend med fokus på återanvändbar struktur, användarupplevelse och samarbete kring innehållshantering.' },
    },
    toolboxTitle: 'Min verktygslåda',
    toolboxIntro: 'Här är några av teknikerna och verktygen jag har arbetat med i universitetsprojekt, yrkesroller och egna projekt.',
    skills: [
      { title: 'Programmering', items: ['TypeScript', 'JavaScript', 'Python', 'PHP', 'C#', 'SQL', 'HTML', 'CSS'] },
      { title: 'Frontend och mobil', items: ['React.js', 'React Native', 'Vue.js', 'jQuery', 'Tailwind', 'NativeWind', 'Expo'] },
      { title: 'Backend och plattformar', items: ['Node.js', 'Laravel', 'ASP.NET', '.NET', 'Strapi', 'REST API:er'] },
      { title: 'AI och automatisering', items: ['Stora språkmodeller', 'AI-agenter', 'OCR', 'MCP', 'Dokumenthantering', 'Arbetsflöden med mänsklig granskning'] },
      { title: 'Affär och digitala produkter', items: ['Shopify', 'DynaMaker', 'Odoo', 'WordPress', 'Excel'] },
      { title: 'Utanför koden', items: ['Produktutveckling', 'Teknisk konsultation', 'Intressentdialog', 'Projektkoordinering', 'Teamledning', 'Affärsprocessanalys'] },
    ],
    ideasTitle: 'Vad händer härnäst?',
    ideasIntro: 'De flesta projekt börjar med en fråga. Varför tar det så lång tid? Kan det bli enklare? Vad händer om vi bygger det på ett annat sätt? Här är några områden jag är nyfiken på.',
    ideas: [
      { title: 'AI i vardagliga affärsprocesser', body: ['Jag är intresserad av hur AI kan hjälpa verksamheter, särskilt inom inköp, kundservice, redovisning och informationshantering.', 'Hur kan återkommande arbete automatiseras samtidigt som människor behåller kontrollen över viktiga beslut?'] },
      { title: 'Bättre affärssystem', body: ['Jag utforskar hur befintliga affärssystem, integrationer och AI kan kombineras för att förenkla arbetsflöden och göra verksamhetsinformation mer tillgänglig.'] },
      { title: 'Från idé till produkt', body: ['Jag tycker om att hitta ett problem, förstå vilka som upplever det och bygga något de kan använda.', 'Framöver vill jag gärna ta större ansvar för hela resan, från det första kundsamtalet till att utveckla och växa ett företag.'] },
      { title: 'Teknik möter affär', body: ['Jag valde industriell ekonomi efter webbutveckling eftersom jag ville förstå fler av besluten kring teknik.', 'Jag är särskilt intresserad av produktutveckling, entreprenörskap, teknisk konsultation och de affärsmöjligheter som ny teknik skapar.'] },
    ],
    contactTitle: 'Låt oss bygga något.',
    contactBody: ['Jag studerar industriell ekonomi vid Linköpings universitet och räknar med att ta examen 2029.', 'Jag är intresserad av praktik, deltidsroller och projekt där jag kan kombinera mjukvaruutveckling, AI och affär. Hör gärna av dig, oavsett om du har en roll i åtanke eller vill diskutera en idé.'],
    availability: 'Öppen för möjligheter · sommaren 2027', location: 'Linköping, Sverige', downloadCv: 'Ladda ner CV', email: 'Skicka e-post', linkedin: 'LinkedIn', github: 'GitHub', projectDetails: 'Projektinformation', illustrative: 'Illustrativt gränssnitt · syntetiska data',
  },
}

type ProjectSection = NonNullable<WorkshopProject['sections']>[number]

const projectStories: Record<Language, Partial<Record<WorkshopProjectKey, ProjectSection[]>>> = {
  en: {
    ai: [
      { title: 'The challenge', paragraphs: [
        'During my internship at Nordic Capital, I joined the AI Task Force and worked across the Stockholm and London offices on a recurring portfolio reporting process.',
        'The workflow brought together information from multiple sources, analysis and presentation materials. Completing it manually could take about four weeks.',
      ] },
      { title: 'My contribution', paragraphs: [
        'I worked in a two-person development team across the frontend and backend. I built parts of the interface for inspecting extracted information, tracing figures back to their sources and reviewing AI-generated output before approval.',
        'I also contributed to the presentation generation workflow and evaluated document processing, language models and agent-based approaches.',
      ] },
      { title: 'Building trust in AI', paragraphs: [
        'Users needed to see where information came from, inspect source material and correct it when necessary. Traceability, validation and human review were built into the workflow.',
      ] },
      { title: 'Working with stakeholders', paragraphs: [
        'We worked with internal stakeholders, met daily and regularly demonstrated our progress to senior colleagues. Their feedback helped translate business needs into technical decisions.',
      ] },
      { title: 'The outcome', paragraphs: [
        'Development testing indicated that a workflow which could take around four weeks manually might be completed in hours or a day. This is an estimate from testing, not a measured production result. The project continued after my internship.',
      ] },
      { title: 'What I learned', paragraphs: [
        'Introducing AI into an established organisation depends on more than model capability. Reliability, usability and understanding how people work matter just as much.',
      ] },
    ],
    shopify: [
      { title: 'The opportunity', paragraphs: [
        'At Skymaker, I work with DynaMaker, a platform for building interactive product configurators. Manufacturers and retailers can use product configuration to help customers choose options that fit their needs.',
        'Connecting configurators with an existing Shopify storefront can make that experience easier to offer to online retailers.',
      ] },
      { title: 'My contribution', paragraphs: [
        "I independently developed and launched a Shopify integration that connects DynaMaker product configuration with Shopify storefronts. The work involved understanding how the two platforms could work together and how configurable products could be presented in an existing store.",
      ] },
      { title: 'The business perspective', paragraphs: [
        'I found it interesting to consider how an integration could broaden the potential customer base of an existing software product, alongside the engineering requirements.',
      ] },
      { title: 'Beyond the integration', paragraphs: [
        'My role at Skymaker has also included prototypes, customer projects, user experience improvements and core platform functionality. Working in a small software company has given me a view of several stages of product development.',
      ] },
      { title: 'What I learned', paragraphs: [
        'This work strengthened my interest in the commercial side of software development and showed me how engineering decisions can influence the markets a product can reach.',
      ] },
    ],
    biglenz: [
      { title: 'A practical e-commerce project', paragraphs: [
        'The project listed in my portfolio is a custom Shopify store for BigLenz, built and launched as freelance work in late 2025.',
        'This is separate from my current software development role at Skymaker AB.',
      ] },
      { title: 'My contribution', paragraphs: [
        'I developed the store with a focus on its design and structure. The work combined Shopify, JavaScript and CSS.',
      ] },
      { title: 'What I learned', paragraphs: [
        'The project strengthened my interest in how software choices shape the way people discover and use a digital product.',
      ] },
    ],
    mountain: [
      { title: 'The idea', paragraphs: [
        'I spent several years competing in alpine skiing while studying web development. I wanted my portfolio to bring those parts of my life together, so I built an interactive mountain.',
      ] },
      { title: 'Designing the experience', paragraphs: [
        'The gondola represents my education; the racecourse introduces chapters from my experience; the house tells a personal story; and the workshop brings together projects I have built. The mine represents my summers at LKAB.',
      ] },
      { title: 'The engineering challenge', paragraphs: [
        'Camera movement, navigation, loading, rendering performance and interaction need to work together in a browser and on different devices.',
      ] },
      { title: 'Two ways to explore', paragraphs: [
        'The classic portfolio provides a direct overview. The mountain offers a more personal, interactive way to explore the same story.',
      ] },
      { title: 'What I learned', paragraphs: [
        'This project has let me experiment with creative development and think more deeply about how people move through digital spaces. It is also my closest combination of ski racing and programming.',
      ] },
    ],
    monitoring: [
      { title: 'The challenge', paragraphs: [
        'Maintaining multiple websites involves recurring checks that can be time-consuming to perform manually.',
      ] },
      { title: 'What I built', paragraphs: [
        'I developed an internal administration interface that checks website links and HTTP status codes, DNS records and name servers, and SSL certificate validity and expiry. Issues can be reported by email and Slack.',
      ] },
      { title: 'Key functionality', bullets: [
        'Automated website checks', 'Broken-link and status-code detection', 'DNS and SSL monitoring', 'Centralised issue reporting',
      ] },
      { title: 'What I learned', paragraphs: [
        'The project showed me how focused automation can make recurring operational work easier to manage.',
      ] },
    ],
    portal: [
      { title: 'The background', paragraphs: [
        'I joined Webgroup at Linköping University and contributed to the student association’s digital platforms while studying Industrial Engineering and Management.',
      ] },
      { title: 'My role', paragraphs: [
        'I served as Vice Chair and Chair. I helped coordinate development work, allocate projects, support team members and contribute to technical direction.',
      ] },
      { title: 'Building a sustainable team', paragraphs: [
        'Student teams change as members graduate or take on new commitments. I worked on clearer structure and development processes to help future members continue maintaining the platforms.',
      ] },
      { title: 'From web to mobile', paragraphs: [
        'My involvement with the association’s digital infrastructure later led me to initiate a mobile app, building on my understanding of the portal and its services.',
      ] },
      { title: 'What I learned', paragraphs: [
        'Leading a volunteer development team taught me about motivation, communication and creating room for others to take ownership.',
      ] },
    ],
  },
  sv: {
    ai: [
      { title: 'Utmaningen', paragraphs: [
        'Under min praktik på Nordic Capital ingick jag i AI Task Force och arbetade mellan kontoren i Stockholm och London med en återkommande rapporteringsprocess för portföljbolag.',
        'Arbetsflödet samlade information från flera källor, analyser och presentationsmaterial. Manuellt kunde processen ta omkring fyra veckor.',
      ] },
      { title: 'Mitt bidrag', paragraphs: [
        'Jag arbetade i ett utvecklingsteam på två personer med både frontend och backend. Jag byggde delar av gränssnittet för att granska extraherad information, spåra siffror till sina källor och kontrollera AI-genererat innehåll innan det godkändes.',
        'Jag bidrog också till flödet för presentationsgenerering och utvärderade dokumenthantering, språkmodeller och AI-agentbaserade metoder.',
      ] },
      { title: 'Att bygga tillit till AI', paragraphs: [
        'Användarna behövde kunna se var informationen kom ifrån, granska källmaterialet och rätta innehåll vid behov. Källspårning, validering och mänsklig granskning byggdes in i arbetsflödet.',
      ] },
      { title: 'Samarbete med verksamheten', paragraphs: [
        'Vi arbetade nära interna intressenter, hade dagliga avstämningar och visade regelbundet våra framsteg för seniora kollegor. Deras återkoppling hjälpte oss att översätta verksamhetens behov till tekniska beslut.',
      ] },
      { title: 'Resultatet', paragraphs: [
        'Tester under utvecklingen visade att ett arbetsflöde som manuellt kunde ta omkring fyra veckor kanske kunde genomföras på timmar eller en dag. Det är en uppskattning från tester, inte ett uppmätt produktionsresultat. Projektet fortsatte efter min praktik.',
      ] },
      { title: 'Vad jag lärde mig', paragraphs: [
        'Att införa AI i en etablerad organisation handlar om mer än modellernas förmåga. Tillförlitlighet, användbarhet och förståelse för hur människor arbetar är lika viktiga.',
      ] },
    ],
    shopify: [
      { title: 'Möjligheten', paragraphs: [
        'På Skymaker arbetar jag med DynaMaker, en plattform för interaktiv produktkonfigurering. Tillverkare och återförsäljare kan använda konfiguratorer för att hjälpa kunder att välja alternativ som passar deras behov.',
        'Om en konfigurator kopplas till en befintlig Shopify-butik blir det enklare för e-handlare att erbjuda den upplevelsen.',
      ] },
      { title: 'Mitt bidrag', paragraphs: [
        'Jag utvecklade och lanserade självständigt en Shopify-integration som kopplar DynaMakers produktkonfigurering till Shopify-butiker. Arbetet innebar att förstå hur plattformarna kunde samverka och hur konfigurerbara produkter kunde presenteras i en befintlig butik.',
      ] },
      { title: 'Affärsperspektivet', paragraphs: [
        'Jag tyckte det var intressant att undersöka hur en integration kan bredda den möjliga kundbasen för en befintlig mjukvaruprodukt, parallellt med de tekniska kraven.',
      ] },
      { title: 'Utöver integrationen', paragraphs: [
        'Min roll på Skymaker har också omfattat prototyper, kundprojekt, förbättringar av användarupplevelsen och kärnfunktioner i plattformen. I ett mindre mjukvarubolag har jag fått se flera delar av produktutvecklingen.',
      ] },
      { title: 'Vad jag lärde mig', paragraphs: [
        'Arbetet stärkte mitt intresse för affärssidan av mjukvaruutveckling och visade hur tekniska beslut kan påverka vilka marknader en produkt kan nå.',
      ] },
    ],
    biglenz: [
      { title: 'Ett konkret e-handelsprojekt', paragraphs: [
        'Projektet som finns beskrivet i min portfolio är en anpassad Shopify-butik för BigLenz, byggd och lanserad som frilansarbete i slutet av 2025.',
        'Det här är ett separat projekt från min nuvarande systemutvecklarroll på Skymaker AB.',
      ] },
      { title: 'Mitt bidrag', paragraphs: [
        'Jag utvecklade butiken med fokus på design och struktur. Arbetet kombinerade Shopify, JavaScript och CSS.',
      ] },
      { title: 'Vad jag lärde mig', paragraphs: [
        'Projektet väckte mitt intresse för hur tekniska beslut påverkar hur människor hittar och använder en digital produkt.',
      ] },
    ],
    mountain: [
      { title: 'Idén', paragraphs: [
        'Jag tävlade i alpint under flera år samtidigt som jag studerade webbutveckling. Jag ville förena de delarna av mitt liv i portfolion och byggde därför ett interaktivt berg.',
      ] },
      { title: 'Att utforma upplevelsen', paragraphs: [
        'Liften representerar min utbildning, slalombanan introducerar kapitel ur min erfarenhet, huset berättar om mig och verkstaden samlar projekt jag har byggt. Gruvan representerar mina somrar på LKAB.',
      ] },
      { title: 'Den tekniska utmaningen', paragraphs: [
        'Kamerarörelser, navigering, laddning, renderingsprestanda och interaktion behöver fungera tillsammans i webbläsaren och på olika enheter.',
      ] },
      { title: 'Två sätt att utforska', paragraphs: [
        'Den klassiska portfolion ger en direkt överblick. Berget erbjuder ett mer personligt och interaktivt sätt att ta del av samma berättelse.',
      ] },
      { title: 'Vad jag lärde mig', paragraphs: [
        'Projektet har låtit mig utforska kreativ utveckling och fundera mer på hur människor rör sig genom digitala miljöer. Det är också mitt närmaste möte mellan alpint och programmering.',
      ] },
    ],
    monitoring: [
      { title: 'Utmaningen', paragraphs: [
        'Att underhålla flera webbplatser innebär återkommande kontroller som kan ta tid när de görs manuellt.',
      ] },
      { title: 'Det jag byggde', paragraphs: [
        'Jag utvecklade ett internt administrationsgränssnitt som kontrollerar länkar och HTTP-statuskoder, DNS-poster och namnservrar samt giltighet och utgångsdatum för SSL-certifikat. Problem kan rapporteras via e-post och Slack.',
      ] },
      { title: 'Viktiga funktioner', bullets: [
        'Automatiska webbplatskontroller', 'Hittar brutna länkar och statuskoder', 'DNS- och SSL-övervakning', 'Samlad rapportering av problem',
      ] },
      { title: 'Vad jag lärde mig', paragraphs: [
        'Projektet visade hur avgränsad automatisering kan förenkla återkommande operativt arbete.',
      ] },
    ],
    portal: [
      { title: 'Bakgrunden', paragraphs: [
        'Jag gick med i Webgroup vid Linköpings universitet och bidrog till sektionens digitala plattformar vid sidan av studierna i industriell ekonomi.',
      ] },
      { title: 'Min roll', paragraphs: [
        'Jag var både vice ordförande och ordförande. Jag samordnade utvecklingsarbete, fördelade projekt, stöttade gruppmedlemmar och bidrog till den tekniska inriktningen.',
      ] },
      { title: 'Ett hållbart team', paragraphs: [
        'Studentgrupper förändras när medlemmar tar examen eller får andra åtaganden. Jag arbetade med tydligare struktur och utvecklingsprocesser så att framtida medlemmar lättare kunde fortsätta förvalta plattformarna.',
      ] },
      { title: 'Från webb till mobil', paragraphs: [
        'Mitt engagemang i sektionens digitala infrastruktur ledde senare till att jag tog initiativ till en mobilapp, med förståelse för portalen och tjänsterna som grund.',
      ] },
      { title: 'Vad jag lärde mig', paragraphs: [
        'Att leda ett ideellt utvecklingsteam lärde mig om motivation, kommunikation och hur man skapar utrymme för att fler ska ta ansvar.',
      ] },
    ],
  },
}

const projectSections: Record<Language, Partial<Record<WorkshopProjectKey, ProjectSection[]>>> = {
  en: {
    ...projectStories.en,
    app: [
      { title: 'Why I built it', paragraphs: [
        'I started the project on my own initiative: I wanted to learn React Native and contribute to I-sektionen. It grew alongside my studies as a volunteer project.',
      ] },
      { title: 'My contribution', paragraphs: [
        'I have worked across the mobile app, API integrations, authentication and a substantial part of the backend. I also built organiser tools for managing participation and checking in attendees.',
      ] },
      { title: 'The engineering challenge', paragraphs: [
        'The application needs to support busy periods while keeping backend costs manageable. I reduced unnecessary requests and response sizes, added pagination and lazy-loaded images. Permissions and ownership also need to work consistently across events and bookings.',
      ] },
      { title: 'The outcome', paragraphs: [
        'The app is live on the App Store. It brings section news, events, meetings, bookings and a calendar together for students.',
      ] },
      { title: 'What I learned', paragraphs: [
        'Building something people rely on makes performance, reliability and small usability details as important as adding features.',
      ] },
    ],
  },
  sv: {
    ...projectStories.sv,
    app: [
      { title: 'Varför jag byggde appen', paragraphs: [
        'Jag tog initiativ till projektet för att lära mig React Native och bidra till I-sektionen. Det har vuxit fram vid sidan av studierna som ett ideellt projekt.',
      ] },
      { title: 'Mitt bidrag', paragraphs: [
        'Jag har arbetat med mobilappen, API-integrationer, autentisering och en stor del av backend. Jag byggde också arrangörsverktyg för deltagarhantering och incheckning.',
      ] },
      { title: 'Den tekniska utmaningen', paragraphs: [
        'Appen behöver klara perioder med hög aktivitet samtidigt som backendkostnaden hålls nere. Jag minskade onödiga anrop och svarsstorlekar, lade till paginering och laddning av bilder vid behov. Behörigheter och ägarskap behöver också fungera konsekvent för evenemang och bokningar.',
      ] },
      { title: 'Resultatet', paragraphs: [
        'Appen finns på App Store. Den samlar sektionsnyheter, evenemang, möten, bokningar och kalender för studenter.',
      ] },
      { title: 'Vad jag lärde mig', paragraphs: [
        'När människor förlitar sig på det man bygger blir prestanda, tillförlitlighet och små detaljer i användarupplevelsen lika viktiga som nya funktioner.',
      ] },
    ],
  },
}

function projectById(language: Language, id: number) {
  return (translations[language].projects.items as ProjectSource[]).find(project => project.id === id)
}

export function getWorkshopText(language: Language) {
  return localText[language]
}

export function getWorkshopProjects(language: Language): WorkshopProject[] {
  const strings = localText[language]
  const sections = projectSections[language]
  const app = projectById(language, 1)!
  const portfolio = projectById(language, 2)!
  const monitoring = projectById(language, 3)!
  const portal = projectById(language, 4)!
  const experienceItems = translations[language].experience.items as ExperienceSource[]
  const nordic = experienceItems.find(item => item.company === 'Nordic Capital')!
  const skymaker = experienceItems.find(item => item.company === 'Skymaker AB')!
  const biglenz = experienceItems.find(item => item.tags.includes('Shopify'))!
  const appSections = [
    ...(sections.app ?? []),
    ...(app.architectureDescription ? [{ title: app.architectureHeading ?? (language === 'sv' ? 'Teknik och arkitektur' : 'Technology and architecture'), paragraphs: [app.architectureDescription] }] : []),
  ]
  return [
    { key: 'app', ...strings.projects.app, summary: app.summary, description: app.description, tags: [...new Set([...app.tags, 'REST API', 'Microsoft OAuth'])], images: app.images, href: app.live, hrefLabel: app.liveLabel, features: app.features, sections: appSections },
    { key: 'ai', ...strings.projects.ai, summary: nordic.description, description: nordic.fullDescription ?? nordic.description, tags: language === 'sv' ? ['Python', 'LLM:er', 'AI-agenter', 'OCR', 'Dokumenthantering', 'Mänsklig granskning', 'Datavalidering', 'Presentationsgenerering'] : ['Python', 'LLMs', 'AI agents', 'OCR', 'Document processing', 'Human review', 'Data validation', 'Presentation generation'], images: [], sections: sections.ai },
    { key: 'shopify', ...strings.projects.shopify, summary: skymaker.description, description: strings.projects.shopify.contribution ?? skymaker.description, tags: ['TypeScript', 'JavaScript', 'Shopify', 'DynaMaker', 'API integration'], images: [], sections: sections.shopify },
    { key: 'biglenz', ...strings.projects.biglenz, summary: biglenz.description, description: strings.projects.biglenz.contribution ?? biglenz.description, tags: biglenz.tags, images: [], sections: sections.biglenz },
    { key: 'mountain', ...strings.projects.mountain, summary: portfolio.summary, description: portfolio.description, tags: portfolio.tags, images: portfolio.images, href: portfolio.github, hrefLabel: 'GitHub', sections: sections.mountain },
    { key: 'monitoring', ...strings.projects.monitoring, summary: monitoring.summary, description: monitoring.description, tags: monitoring.tags, images: monitoring.images, href: monitoring.github, hrefLabel: 'GitHub', sections: sections.monitoring },
    { key: 'portal', ...strings.projects.portal, summary: portal.summary, description: portal.description, tags: portal.tags, images: portal.images, href: portal.live, hrefLabel: language === 'sv' ? 'Öppna I-Portalen' : 'Open I-Portalen', sections: sections.portal },
  ]
}
