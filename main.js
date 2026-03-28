// --- Firebase Initialization (Web SDK Compat) ---
// Note: firebaseConfig is defined in index.html (via a script or directly)
// We will use the db initialized in firebase_config.js for simplicity

const firebaseConfig = {
  apiKey: "AIzaSyDK3SG9ixSpUPrO1yIRxkz0vXWMOK3Ro4g",
  authDomain: "product-345fd.firebaseapp.com",
  projectId: "product-345fd",
  storageBucket: "product-345fd.firebasestorage.app",
  messagingSenderId: "53907132444",
  appId: "1:53907132444:web:59c282d658642009d3cfd9",
  measurementId: "G-THJNSHMGX3"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();

// Global state to store current article data
let currentArticleData = null;
let allFetchedArticles = [];

const initialArticles = [
    // --- WORLD (5) ---
    { headline: "Global Peace Summit Concludes in Vienna", summary: "Leaders from 190 nations reach consensus on a new framework for international security and cooperation.", category: "World", image: "https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&q=80&w=1200", author: "Sarah Jenkins", date: "March 14, 2026", type: "LIVE", content: "<p>The Vienna Accord marks a significant shift in global diplomacy...</p>" },
    { headline: "Amazon Protection Pact Shows Early Success", summary: "Deforestation rates drop by 40% following the implementation of new satellite monitoring systems.", category: "World", image: "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&q=80&w=1200", author: "David Atten", date: "March 13, 2026", type: "Normal", content: "<p>New data confirms that the coordinated efforts are paying off...</p>" },
    { headline: "Tokyo's Hyper-Loop Transit System Opens", summary: "The new underground magnetic rail promises to cut cross-city travel time to under five minutes.", category: "World", image: "https://images.unsplash.com/photo-1540959733332-e94e270b4183?auto=format&fit=crop&q=80&w=1200", author: "Kenji Sato", date: "March 12, 2026", type: "Normal", content: "<p>Commuters in Tokyo experienced the future of urban transport today...</p>" },
    { headline: "Rebuilding Efforts in Mediterranean Ports", summary: "A multi-billion dollar initiative aims to modernize historic trade routes for sustainable shipping.", category: "World", image: "https://images.unsplash.com/photo-1516550893923-42d28e5677af?auto=format&fit=crop&q=80&w=1200", author: "Marco Polo", date: "March 11, 2026", type: "Normal", content: "<p>The project will revitalize the local economies while reducing carbon emissions...</p>" },
    { headline: "Cultural Renaissance in West Africa", summary: "New art museums and tech hubs are transforming Lagos and Accra into global creative centers.", category: "World", image: "https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&q=80&w=1200", author: "Amina Okoro", date: "March 10, 2026", type: "News Analysis", content: "<p>A new generation of artists and entrepreneurs is leading the charge...</p>" },

    // --- BUSINESS (5) ---
    { headline: "Market Pulse: Dow Surges as Tech Earnings Beat", summary: "Nvidia and Apple lead a late-day rally after strong reports.", category: "Business", image: "https://images.unsplash.com/photo-1611974717483-9b25026dfad6?auto=format&fit=crop&q=80&w=800", author: "Julian Thorne", date: "March 14, 2026", type: "Normal", content: "<p>Nvidia and Apple lead a late-day rally after strong reports.</p>" },
    { headline: "The End of the Internal Combustion Engine?", summary: "Europe's car makers shift to electric by 2030.", category: "Business", image: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&q=80&w=800", author: "Staff Reporter", date: "March 12, 2026", type: "Normal", content: "<p>Europe's largest car manufacturers announce a complete shift to electric by 2030.</p>" },
    { headline: "Startup Unicorns Pivot to Sustainability", summary: "Venture capital flows into green tech as ESG metrics become mandatory for global listing.", category: "Business", image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=1200", author: "Bill Gateson", date: "March 13, 2026", type: "News Analysis", content: "<p>The shift in investment priorities is reshaping the startup landscape...</p>" },
    { headline: "Digital Yuan Gains Traction in Cross-Border Trade", summary: "New pilot programs in Southeast Asia show promise for blockchain-based central bank currencies.", category: "Business", image: "https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?auto=format&fit=crop&q=80&w=1200", author: "Lee Wei", date: "March 11, 2026", type: "Normal", content: "<p>The efficiency of instant settlement is attracting major trading partners...</p>" },
    { headline: "Retail Giants Adopt Fully Automated Warehouses", summary: "AI-driven logistics systems are doubling processing speeds ahead of the holiday season.", category: "Business", image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=1200", author: "Jeff Bezo", date: "March 10, 2026", type: "Normal", content: "<p>Robotic arms and AI pathfinding are now the standard in modern logistics...</p>" },

    // --- TECH (5) ---
    { headline: "Global Accord Reached on AI Ethics", summary: "140 nations sign a binding treaty governing AI development.", category: "Tech", image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&q=80&w=1200", author: "Elena Vance", date: "March 14, 2026", type: "LIVE", content: "<p>A historic summit in Geneva concludes with strict AI regulations...</p>" },
    { headline: "Quantum Computers Reach 10,000 Qubits", summary: "The latest milestone from Google and IBM marks the end of classical encryption as we know it.", category: "Tech", image: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&q=80&w=1200", author: "Linus Tech", date: "March 13, 2026", type: "News Analysis", content: "<p>The power of quantum processing is growing exponentially...</p>" },
    { headline: "Augmented Reality Glasses Replace Smartphones", summary: "Sales of AR wearables surpass mobile phones for the first time in North American markets.", category: "Tech", image: "https://images.unsplash.com/photo-1592477976562-4c3cf6a2155a?auto=format&fit=crop&q=80&w=1200", author: "Mark Zuckerberg", date: "March 12, 2026", type: "Normal", content: "<p>The screen in your pocket is moving to your face...</p>" },
    { headline: "Fusion Energy Prototype Powers Small City", summary: "The experimental reactor in France successfully sustained a stable plasma for 48 hours.", category: "Tech", image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=1200", author: "Tony Stark", date: "March 11, 2026", type: "Normal", content: "<p>This breakthrough brings us one step closer to infinite clean energy...</p>" },
    { headline: "Neuralink Enables Mind-to-Text Typing", summary: "New clinical trials show paralyzed patients typing at 90 words per minute using only thought.", category: "Tech", image: "https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&q=80&w=1200", author: "Elon Musk", date: "March 10, 2026", type: "Normal", content: "<p>The interface between brain and machine is reaching unprecedented speeds...</p>" },

    // --- SCIENCE (5) ---
    { headline: "SpaceX Successfully Lands Starship on Mars Surface", summary: "The historic mission marks the first step towards permanent human presence on the Red Planet.", category: "Science", image: "https://images.unsplash.com/photo-1585829365234-781fdb509127?auto=format&fit=crop&q=80&w=1200", author: "Marcus Thorne", date: "March 14, 2026", type: "Normal", content: "<p>Starship successfully touched down on the Martian surface.</p>" },
    { headline: "NASA's Artemis III Prepares for Lunar Landing", summary: "The mission aims to search for water ice in craters.", category: "Science", image: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&q=80&w=800", author: "Staff Reporter", date: "March 13, 2026", type: "Normal", content: "<p>The mission aims to search for water ice in craters.</p>" },
    { headline: "James Webb Telescope Discovers Breathable Atmosphere", summary: "The exoplanet K2-18b shows strong signs of oxygen and water vapor in its upper atmosphere.", category: "Science", image: "https://images.unsplash.com/photo-1464802686167-b939a6910659?auto=format&fit=crop&q=80&w=1200", author: "Neil deGrasse", date: "March 12, 2026", type: "Normal", content: "<p>The search for extraterrestrial life just got more exciting...</p>" },
    { headline: "Genetically Engineered Trees Combat Climate Change", summary: "New hybrid species can absorb three times more CO2 than traditional oak or pine.", category: "Science", image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&q=80&w=1200", author: "Jane Goodall", date: "March 11, 2026", type: "Normal", content: "<p>Synthetic biology is providing new tools for environmental restoration...</p>" },
    { headline: "Mammoth De-Extinction Project Reaches Milestone", summary: "The first viable hybrid calf is expected to be born in a controlled sanctuary by 2027.", category: "Science", image: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1200", author: "Ian Malcolm", date: "March 10, 2026", type: "Dispatch", content: "<p>Life, uh, finds a way...</p>" },

    // --- HEALTH (5) ---
    { headline: "Urban Green Spaces Linked to Longer Life", summary: "New research reveals profound biological impact.", category: "Health", image: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&q=80&w=800", author: "Staff Reporter", date: "March 11, 2026", type: "Normal", content: "<p>Long-term research reveals profound biological impact.</p>" },
    { headline: "Universal Cancer Vaccine Enters Phase III Trials", summary: "The mRNA-based therapy has shown a 95% success rate in preventing recurrence of major tumor types.", category: "Health", image: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=1200", author: "Dr. Gregory House", date: "March 14, 2026", type: "LIVE", content: "<p>The final stage of testing for the world's first broad-spectrum vaccine...</p>" },
    { headline: "Personalized Nutrition Based on Gut Microbiome", summary: "New AI apps can design the perfect diet for your specific internal bacteria profile.", category: "Health", image: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80&w=1200", author: "Wellness Expert", date: "March 13, 2026", type: "Normal", content: "<p>Your gut health is the key to overall longevity...</p>" },
    { headline: "Wearable Organs: The End of Dialysis", summary: "Compact, portable kidney filters allow patients to live normal lives without hospital visits.", category: "Health", image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=1200", author: "Medical Tech", date: "March 12, 2026", type: "Normal", content: "<p>Bio-engineering is providing freedom to millions...</p>" },
    { headline: "Mediterranean Diet 2.0: The Superfood Evolution", summary: "Scientists identify five ancient grains that boost cognitive function in elderly populations.", category: "Health", image: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&q=80&w=1200", author: "Nutritionist", date: "March 10, 2026", type: "Normal", content: "<p>The secret to long life might be in these forgotten seeds...</p>" },

    // --- POLITICS (5) ---
    { headline: "Global Trade Accord Faces New Challenges", summary: "Discussions in Geneva stall over digital service taxes and AI intellectual property rights.", category: "Politics", image: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&q=80&w=1200", author: "Frank Underwood", date: "March 14, 2026", type: "Normal", content: "<p>Political maneuvering continues behind closed doors...</p>" },
    { headline: "Senate Passes Historic Carbon Tax Bill", summary: "The bipartisan legislation aims to make the US carbon neutral by 2045 through aggressive market incentives.", category: "Politics", image: "https://images.unsplash.com/photo-1541872703-74c5e443d1f9?auto=format&fit=crop&q=80&w=1200", author: "Jed Bartlet", date: "March 13, 2026", type: "Normal", content: "<p>A rare moment of cooperation in Washington...</p>" },
    { headline: "New European Union Expansion Proposed", summary: "Ukraine, Moldova, and Georgia move closer to full membership following security treaty.", category: "Politics", image: "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&q=80&w=1200", author: "Birgitte Nyborg", date: "March 12, 2026", type: "Normal", content: "<p>The geopolitical map of Europe is changing once again...</p>" },
    { headline: "AI Governance Agency to be Based in Singapore", summary: "The UN announces the new headquarters for the global monitoring of autonomous weapons systems.", category: "Politics", image: "https://images.unsplash.com/photo-1521791136064-7986c2959213?auto=format&fit=crop&q=80&w=1200", author: "Ban Ki-moon", date: "March 11, 2026", type: "Normal", content: "<p>Neutral ground for the most important technology of our time...</p>" },
    { headline: "The Rise of Decentralized Cities", summary: "New legislation allows digital nomads to vote in local elections based on physical presence, not citizenship.", category: "Politics", image: "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&q=80&w=1200", author: "V. Buterin", date: "March 10, 2026", type: "News Analysis", content: "<p>The definition of modern citizenship is being redefined by technology...</p>" },

    // --- ENTERTAINMENT (5) ---
    { headline: "Cannes Film Festival Highlights Digital Actors", summary: "The first AI-generated lead performance receives a ten-minute standing ovation.", category: "Entertainment", image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=1200", author: "Roger Ebert", date: "March 14, 2026", type: "Normal", content: "<p>Cinema history was made tonight in France...</p>" },
    { headline: "Metaverse Concert Breaks Attendance Records", summary: "Taylor Swift's virtual tour reaches 500 million fans simultaneously in a high-fidelity digital stadium.", category: "Entertainment", image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80&w=1200", author: "Pop Culture", date: "March 13, 2026", type: "LIVE", content: "<p>The barrier between performer and audience has vanished...</p>" },
    { headline: "Broadway Revives Classics with Holograms", summary: "Legendary performers from the 50s return to the stage in a new series of sold-out shows.", category: "Entertainment", image: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&q=80&w=1200", author: "Theater Critic", date: "March 12, 2026", type: "Normal", content: "<p>Nostalgia meets high-tech in this stunning new production...</p>" },
    { headline: "Streaming Platforms Pivot to Interactive Reality", summary: "New shows allow viewers to change the plot in real-time through simple eye-tracking and voice commands.", category: "Entertainment", image: "https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?auto=format&fit=crop&q=80&w=1200", author: "Tech Entertainment", date: "March 11, 2026", type: "Normal", content: "<p>You are no longer just a spectator; you are the director...</p>" },
    { headline: "Retro Gaming Museum Opens in Kyoto", summary: "Nintendo and Sega collaborate to preserve the history of 8-bit and 16-bit entertainment.", category: "Entertainment", image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=1200", author: "Shigeru M.", date: "March 10, 2026", type: "Normal", content: "<p>A journey back to the roots of digital play...</p>" },

    // --- STYLE (5) ---
    { headline: "Digital Fabrics: The Future of High Fashion", summary: "Designers in Milan showcase garments that change color and texture via a smartphone app.", category: "Style", image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=1200", author: "Anna Wintour", date: "March 14, 2026", type: "Normal", content: "<p>Wearable technology has never looked so chic...</p>" },
    { headline: "Sustainable Leather from Mushroom Roots", summary: "Major luxury brands commit to using lab-grown mycelium for all accessories by 2028.", category: "Style", image: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&q=80&w=1200", author: "Eco Fashion", date: "March 13, 2026", type: "Normal", content: "<p>High-end fashion is finally embracing the circular economy...</p>" },
    { headline: "Streetwear's Shift to Functional Utility", summary: "Minimalist designs with built-in climate control become the dominant trend in London and New York.", category: "Style", image: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=1200", author: "Hype Beast", date: "March 12, 2026", type: "Normal", content: "<p>Practicality is the new cool...</p>" },
    { headline: "Virtual Wardrobes for the Digital Self", summary: "Users are spending more on outfits for their avatars than for their physical bodies.", category: "Style", image: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&q=80&w=1200", author: "Meta Stylist", date: "March 11, 2026", type: "Normal", content: "<p>Identity in the metaverse is defined by what you wear...</p>" },
    { headline: "The Return of 90s Minimalism", summary: "Clean lines and monochromatic palettes dominate the spring collections in Paris.", category: "Style", image: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&q=80&w=1200", author: "Coco Chanel", date: "March 10, 2026", type: "Normal", content: "<p>Simplicity is the ultimate sophistication...</p>" },

    // --- TRAVEL (5) ---
    { headline: "Space Hotels Open for Commercial Bookings", summary: "The first orbital sanctuary offers 14-day stays with stunning views of the Earth and Moon.", category: "Travel", image: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&q=80&w=1200", author: "Neil Armstrong", date: "March 14, 2026", type: "Dispatch", content: "<p>The final frontier is now open for tourism...</p>" },
    { headline: "Antarctica's Eco-Resorts: Sustainable Luxury", summary: "Strict regulations and high-tech domes allow for zero-impact exploration of the frozen continent.", category: "Travel", image: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&q=80&w=1200", author: "Polar Guide", date: "March 13, 2026", type: "Normal", content: "<p>Experience the raw beauty of the south pole without leaving a footprint...</p>" },
    { headline: "The Rise of Regenerative Tourism", summary: "New programs allow travelers to pay for their trips by participating in local reforestation and cleaning projects.", category: "Travel", image: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&q=80&w=1200", author: "Eco Traveler", date: "March 12, 2026", type: "Normal", content: "<p>Travel that gives back to the earth...</p>" },
    { headline: "High-Speed Rail Across the Bering Strait", summary: "The proposed bridge-tunnel link between Alaska and Siberia receives funding approval.", category: "Travel", image: "https://images.unsplash.com/photo-1474487056287-7660c1e7476a?auto=format&fit=crop&q=80&w=1200", author: "Global Nomad", date: "March 11, 2026", type: "Normal", content: "<p>A train ride from New York to London might soon be possible...</p>" },
    { headline: "Bhutan Becomes the First Carbon-Negative Hub", summary: "The Himalayan kingdom launches new digital nomad visas for sustainable tech workers.", category: "Travel", image: "https://images.unsplash.com/photo-1506466010722-395aa2bef877?auto=format&fit=crop&q=80&w=1200", author: "Himalayan Explorer", date: "March 10, 2026", type: "Normal", content: "<p>Work from the roof of the world...</p>" }
];

// API Base URL 설정 (IDX 환경 호환성 극대화)
function getApiBaseUrl() {
    const origin = window.location.origin;
    const hostname = window.location.hostname;
    if (hostname.includes('idx.google.com')) {
        return origin.replace(/\/\/\d+-/, (match) => match.replace(/\d+/, "8787"));
    }
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'http://localhost:8787';
    }
    return ''; // 배포 환경
}
const API_BASE_URL = getApiBaseUrl();

async function fetchAllArticles() {
    try {
        console.log("⚡ Fetching articles from Edge Cache API...");
        const res = await fetch(`${API_BASE_URL}/api/articles`);
        if (!res.ok) throw new Error("API Fetch Failed");
        
        const dbArticles = await res.json();
        
        // Merge with initial articles if DB is empty or for baseline coverage
        allFetchedArticles = [...dbArticles, ...initialArticles];
        return allFetchedArticles;
    } catch (err) {
        console.error("Cache API Error, falling back to initial data:", err);
        return initialArticles;
    }
}

function getAllArticles() {
    return allFetchedArticles.length ? allFetchedArticles : initialArticles;
}

// NewsSlideshow Web Component
class NewsSlideshow extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.currentSlide = 0;
        this.slides = initialArticles.slice(0, 3);
    }
    connectedCallback() { this.render(); this.startAutoSlide(); }
    startAutoSlide() { if (this.timer) clearInterval(this.timer); this.timer = setInterval(() => { this.nextSlide(); }, 5000); }
    nextSlide() { this.currentSlide = (this.currentSlide + 1) % this.slides.length; this.render(); }
    handleSlideClick() {
        const slide = this.slides[this.currentSlide];
        currentArticleData = { 
            headline: slide.headline, 
            summary: slide.summary, 
            content: slide.content, 
            image: slide.image, 
            author: slide.author, 
            date: slide.date, 
            type: slide.type,
            category: slide.category || "World" // 슬라이드에도 카테고리 추가
        };
        window.dispatchEvent(new CustomEvent('article-click'));
    }
    render() {
        const slide = this.slides[this.currentSlide];
        if (!slide) return;
        this.shadowRoot.innerHTML = `
            <style>
                :host { display: block; width: 100%; position: relative; margin-bottom: 25px; }
                .slideshow-container { position: relative; width: 100%; aspect-ratio: 16 / 9; overflow: hidden; background: #000; cursor: pointer; border-radius: 2px; }
                .slide-image { width: 100%; height: 100%; object-fit: cover; opacity: 0.85; transition: opacity 0.5s; }
                .slide-content { position: absolute; bottom: 0; left: 0; right: 0; padding: 30px; background: linear-gradient(transparent, rgba(0,0,0,0.9)); color: #fff; }
                .slide-title { font-family: 'Libre Baskerville', serif; font-size: 28px; font-weight: 700; margin-bottom: 10px; line-height: 1.2; }
                .slide-summary { font-family: 'PT Serif', serif; font-size: 15px; opacity: 0.9; line-height: 1.4; }
                .indicators { position: absolute; top: 20px; right: 20px; display: flex; gap: 8px; }
                .dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,0.3); cursor: pointer; }
                .dot.active { background: #fff; }
            </style>
            <div class="slideshow-container" id="slideshow-box">
                <img class="slide-image" src="${slide.image}" alt="${slide.headline}">
                <div class="slide-content">
                    <h2 class="slide-title">${slide.headline}</h2>
                    <p class="slide-summary">${slide.summary}</p>
                </div>
                <div class="indicators">
                    ${this.slides.map((_, i) => `<div class="dot ${i === this.currentSlide ? 'active' : ''}"></div>`).join('')}
                </div>
            </div>
        `;
        this.shadowRoot.getElementById('slideshow-box').onclick = () => this.handleSlideClick();
    }
}

// MarketIndex Web Component
class MarketIndex extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    connectedCallback() { this.render(); }
    render() {
        const name = this.getAttribute('name') || '';
        const value = this.getAttribute('value') || '';
        const change = this.getAttribute('change') || '';
        const percent = this.getAttribute('percent') || '';
        const isUp = change.startsWith('+');
        this.shadowRoot.innerHTML = `
            <style>
                :host { display: flex; flex-direction: column; gap: 2px; font-family: 'Inter', sans-serif; }
                .name { font-weight: 800; font-size: 10px; color: var(--text-muted, #666); text-transform: uppercase; }
                .value { font-weight: 700; font-size: 16px; color: var(--text-primary, #121212); }
                .change { font-weight: 700; font-size: 12px; color: ${isUp ? '#008a00' : '#d42027'}; }
            </style>
            <span class="name">${name}</span>
            <span class="value">${value}</span>
            <span class="change">${change} (${percent})</span>
        `;
    }
}

// NewsArticle Web Component
class NewsArticle extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: 'open' }); }
    connectedCallback() { this.render(); }
    static get observedAttributes() { return ['headline', 'summary', 'image', 'size', 'type', 'content', 'author', 'date']; }
    attributeChangedCallback() { this.render(); }
    handleArticleClick() {
        currentArticleData = {
            headline: this.getAttribute('headline'), 
            summary: this.getAttribute('summary'),
            content: this.getAttribute('content') || `<p>${this.getAttribute('summary')}</p>`,
            image: this.getAttribute('image'), 
            author: this.getAttribute('author'), 
            date: this.getAttribute('date'), 
            type: this.getAttribute('type'),
            category: this.getAttribute('category') // 카테고리 데이터 누락 수정
        };
        window.dispatchEvent(new CustomEvent('article-click'));
    }
    render() {
        const headline = this.getAttribute('headline') || '';
        const summary = this.getAttribute('summary') || '';
        let image = this.getAttribute('image') || '';
        const type = this.getAttribute('type') || '';
        const size = this.getAttribute('size') || 'normal';
        
        // 이미지가 없을 경우 플레이스홀더 처리 (선택사항)
        if (!image) image = 'https://via.placeholder.com/800x450?text=The+Modern+Times';

        this.shadowRoot.innerHTML = `
            <style>
                :host { display: block; margin-bottom: 25px; padding-bottom: 20px; border-bottom: 1px solid var(--border-nyt, #dfdfdf); cursor: pointer; transition: transform 0.2s ease, opacity 0.2s; }
                :host(:hover) { opacity: 0.9; transform: translateY(-2px); }
                .article { display: flex; flex-direction: column; gap: 12px; }
                .type-label { font-family: 'Inter', sans-serif; font-size: 10px; font-weight: 800; color: ${type === 'LIVE' ? '#d42027' : '#6366f1'}; text-transform: uppercase; margin-bottom: 2px; display: ${type && type !== 'Normal' ? 'block' : 'none'}; }
                .headline { font-family: 'Libre Baskerville', serif; font-size: ${size === 'small' ? '16px' : '24px'}; line-height: 1.2; font-weight: 700; margin: 0; color: var(--text-primary); }
                .summary { font-family: 'PT Serif', serif; font-size: ${size === 'small' ? '13px' : '15px'}; line-height: 1.45; color: var(--text-secondary); margin: 0; }
                .image-container { width: 100%; position: relative; overflow: hidden; border-radius: 4px; aspect-ratio: 16 / 9; background: #f0f0f0; }
                .image-container img { width: 100%; height: 100%; object-fit: cover; transition: scale 0.5s ease; }
                :host(:hover) .image-container img { scale: 1.05; }
            </style>
            <div class="article" id="article-box">
                <div class="image-container"><img src="${image}" loading="lazy"></div>
                <div class="content-area">
                    <div class="type-label">${type}</div>
                    <h2 class="headline">${headline}</h2>
                    <p class="summary">${summary}</p>
                </div>
            </div>
        `;
        this.shadowRoot.getElementById('article-box').onclick = () => this.handleArticleClick();
    }
}

customElements.define('news-slideshow', NewsSlideshow);
customElements.define('market-index', MarketIndex);
customElements.define('news-article', NewsArticle);

// Load Published Articles from LocalStorage
function loadExternalArticles() {
    const allArticles = getAllArticles();
    const container = document.getElementById('user-articles');
    if (container) {
        container.innerHTML = '';
        // Show top 3 non-slideshow articles in the center feed
        allArticles.slice(3, 6).forEach(art => {
            const artEl = document.createElement('news-article');
            artEl.setAttribute('headline', art.headline);
            artEl.setAttribute('summary', art.summary);
            artEl.setAttribute('image', art.image);
            artEl.setAttribute('category', art.category);
            artEl.setAttribute('date', art.date);
            artEl.setAttribute('author', art.author);
            artEl.setAttribute('content', art.content);
            artEl.setAttribute('type', art.type || 'Normal');
            container.appendChild(artEl);
        });
    }
}

// Attach filterByCategory to window for inline onclick access
window.filterByCategory = filterByCategory;

// Home Page Category Sections
function populateHomePageCategories() {
    const container = document.getElementById('homepage-category-sections');
    if (!container) return;
    const categories = ["World", "Business", "Tech", "Science", "Health", "Politics", "Entertainment", "Style", "Travel"];
    const allArticles = getAllArticles();
    container.innerHTML = '';
    
    categories.forEach(cat => {
        const catArticles = allArticles.filter(art => art.category === cat).slice(0, 4); // 4개로 다시 복구
        if (catArticles.length === 0) return;
        
        const section = document.createElement('div');
        section.className = 'homepage-cat-section';
        section.innerHTML = `<div class="section-title" style="cursor:pointer;" onclick="filterByCategory('${cat}')">${cat} &rsaquo;</div><div class="cat-articles-grid"></div>`;
        
        const grid = section.querySelector('.cat-articles-grid');
        catArticles.forEach((art, index) => {
            const artEl = document.createElement('news-article');
            artEl.setAttribute('headline', art.headline); 
            artEl.setAttribute('summary', art.summary);
            artEl.setAttribute('image', art.image); 
            artEl.setAttribute('size', index === 0 ? 'normal' : 'small');
            artEl.setAttribute('type', art.type || 'Normal'); 
            artEl.setAttribute('content', art.content);
            artEl.setAttribute('author', art.author); 
            artEl.setAttribute('date', art.date);
            artEl.setAttribute('category', art.category);
            grid.appendChild(artEl);
        });
        container.appendChild(section);
    });
}

function updateActiveNav(category) {
    const navLinks = document.querySelectorAll('#main-nav-links a');
    navLinks.forEach(link => {
        const linkCat = link.getAttribute('data-category');
        const linkView = link.getAttribute('data-view');
        if ((linkCat && linkCat === category) || (linkView && linkView === category)) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// Interstitial Ad & Article Viewer Logic
function setupAdAndViewer() {
    const adModal = document.getElementById('interstitial-modal');
    const articleView = document.getElementById('article-view');
    const closeAdBtn = document.getElementById('close-ad-btn');
    const backToNewsBtn = document.getElementById('back-to-news-btn');
    const fullArticleBody = document.getElementById('full-article-body');
    window.addEventListener('article-click', () => { adModal.classList.remove('hidden'); document.body.style.overflow = 'hidden'; });
    if (closeAdBtn) { closeAdBtn.addEventListener('click', () => { adModal.classList.add('hidden'); document.body.style.overflow = 'auto'; showFullArticle(); }); }
    if (backToNewsBtn) {
        backToNewsBtn.addEventListener('click', () => {
            if (currentArticleData && currentArticleData.category) {
                filterByCategory(currentArticleData.category);
            } else {
                resetHome();
            }
        });
    }

    function showFullArticle() {
        if (!currentArticleData || !articleView || !fullArticleBody) return;
        hideAllViews();
        updateActiveNav(currentArticleData.category); // Highlight category in nav
        fullArticleBody.innerHTML = `
            <div class="article-header">
                <div class="article-meta"><span class="article-tag">${currentArticleData.type}</span><span class="article-date">${currentArticleData.date}</span><span class="article-author">By ${currentArticleData.author}</span></div>
                <h1>${currentArticleData.headline}</h1>
                <p class="article-intro">${currentArticleData.summary}</p>
            </div>
            <div class="article-main-image"><img src="${currentArticleData.image}" alt="${currentArticleData.headline}"></div>
            <div class="article-body-text">${currentArticleData.content}</div>
        `;
        articleView.classList.remove('hidden');
        window.scrollTo(0, 0);
    }
}

// View Management Helpers
function hideAllViews() {
    const views = ['main-content-grid', 'category-view', 'article-view', 'markets-view', 'homepage-category-sections'];
    views.forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('hidden'); });
}

function resetHome() {
    hideAllViews();
    updateActiveNav(null); // Clear active nav
    const mainGrid = document.getElementById('main-content-grid');
    const categorySections = document.getElementById('homepage-category-sections');
    if (mainGrid) mainGrid.classList.remove('hidden');
    if (categorySections) { categorySections.classList.remove('hidden'); populateHomePageCategories(); }
}

// Category Filtering Logic
function filterByCategory(category) {
    const categoryView = document.getElementById('category-view');
    const categoryTitle = document.getElementById('category-title');
    const heroArea = document.getElementById('category-hero-section');
    const sidebarList = document.getElementById('category-sidebar-list');
    const articlesGrid = document.getElementById('category-articles-grid');
    if (!categoryView || !categoryTitle || !heroArea || !sidebarList || !articlesGrid) return;
    hideAllViews();
    updateActiveNav(category); // Highlight active category
    categoryView.classList.remove('hidden');
    categoryTitle.textContent = category;
    const allArticles = getAllArticles();
    const filtered = allArticles.filter(art => art.category === category);
    heroArea.innerHTML = ''; sidebarList.innerHTML = ''; articlesGrid.innerHTML = '';
    if (filtered.length === 0) { heroArea.innerHTML = `<p class="no-articles">No articles found in ${category}.</p>`; return; }
    // Hero
    const hero = filtered[0];
    const heroEl = document.createElement('news-article');
    heroEl.setAttribute('headline', hero.headline); heroEl.setAttribute('summary', hero.summary); heroEl.setAttribute('image', hero.image);
    heroEl.setAttribute('type', hero.type || 'Normal'); heroEl.setAttribute('content', hero.content); heroEl.setAttribute('author', hero.author); heroEl.setAttribute('date', hero.date);
    heroEl.setAttribute('category', hero.category);
    heroArea.appendChild(heroEl);
    // Sidebar
    filtered.slice(1, 3).forEach(art => {
        const artEl = document.createElement('news-article');
        artEl.setAttribute('headline', art.headline); artEl.setAttribute('summary', art.summary); artEl.setAttribute('size', 'small');
        artEl.setAttribute('image', art.image); // Show images in sidebar too
        artEl.setAttribute('type', art.type || 'Normal'); artEl.setAttribute('content', art.content); artEl.setAttribute('author', art.author); artEl.setAttribute('date', art.date);
        artEl.setAttribute('category', art.category);
        sidebarList.appendChild(artEl);
    });
    // Grid
    filtered.slice(3).forEach(art => {
        const artEl = document.createElement('news-article');
        artEl.setAttribute('headline', art.headline); artEl.setAttribute('summary', art.summary); artEl.setAttribute('image', art.image);
        artEl.setAttribute('type', art.type || 'Normal'); artEl.setAttribute('content', art.content); artEl.setAttribute('author', art.author); artEl.setAttribute('date', art.date);
        artEl.setAttribute('category', art.category);
        articlesGrid.appendChild(artEl);
    });
    window.scrollTo(0, 0);
}

// Markets View Logic
const chartInstances = [];

function showMarketsView() {
    const marketsView = document.getElementById('markets-view');
    if (!marketsView) return;

    hideAllViews();
    marketsView.classList.remove('hidden');

    renderAllMarketCharts();
    populateMarketNews();
    window.scrollTo(0, 0);
}

function renderAllMarketCharts() {
    // Clear existing
    chartInstances.forEach(c => c.remove());
    chartInstances.length = 0;

    const marketData = {
        'grid-stocks': [
            { id: 'ch-spx', name: 'S&P 500', symbol: 'SPX', basePrice: 5117, color: '#008a00' },
            { id: 'ch-ndx', name: 'Nasdaq', symbol: 'IXIC', basePrice: 16177, color: '#008a00' },
            { id: 'ch-ks', name: 'KOSPI', symbol: 'KS11', basePrice: 2682, color: '#008a00' }
        ],
        'grid-crypto': [
            { id: 'ch-btc', name: 'Bitcoin', symbol: 'BTC', basePrice: 68500, color: '#f7931a' },
            { id: 'ch-eth', name: 'Ethereum', symbol: 'ETH', basePrice: 3800, color: '#627eea' },
            { id: 'ch-sol', name: 'Solana', symbol: 'SOL', basePrice: 145, color: '#14f195' }
        ],
        'grid-commodities': [
            { id: 'ch-gold', name: 'Gold', symbol: 'GOLD', basePrice: 2158, color: '#ffd700' },
            { id: 'ch-oil', name: 'Crude Oil', symbol: 'WTI', basePrice: 78, color: '#d42027' },
            { id: 'ch-silver', name: 'Silver', symbol: 'SILVER', basePrice: 24.5, color: '#c0c0c0' }
        ],
        'grid-forex': [
            { id: 'ch-eurusd', name: 'EUR / USD', symbol: 'EURUSD', basePrice: 1.089, color: '#003399' },
            { id: 'ch-usdjpy', name: 'USD / JPY', symbol: 'USDJPY', basePrice: 147.5, color: '#bc002d' },
            { id: 'ch-gbpusd', name: 'GBP / USD', symbol: 'GBPUSD', basePrice: 1.281, color: '#cf142b' }
        ]
    };

    for (const [gridId, assets] of Object.entries(marketData)) {
        const grid = document.getElementById(gridId);
        if (!grid) continue;
        grid.innerHTML = '';

        assets.forEach(asset => {
            const card = document.createElement('div');
            card.className = 'chart-widget-card';
            card.innerHTML = `
                <div class="chart-widget-header">
                    <div>
                        <div class="chart-widget-title">${asset.name}</div>
                        <div class="chart-widget-price" id="price-${asset.id}">$${asset.basePrice.toLocaleString()}</div>
                    </div>
                    <div style="font-size:10px; font-weight:800; color:var(--text-muted);">${asset.symbol}</div>
                </div>
                <div id="${asset.id}" class="chart-container-sm"></div>
            `;
            grid.appendChild(card);
            createMiniChart(asset.id, asset.basePrice, asset.color);
        });
    }
}

function createMiniChart(containerId, basePrice, color) {
    const container = document.getElementById(containerId);
    const chart = LightweightCharts.createChart(container, {
        layout: { backgroundColor: 'transparent', textColor: 'var(--text-muted)', fontSize: 10 },
        grid: { vertLines: { visible: false }, horzLines: { color: 'rgba(197, 203, 206, 0.1)' } },
        crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
        rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.3, bottom: 0.25 } },
        timeScale: { borderVisible: false, timeVisible: true },
        handleScroll: false,
        handleScale: false
    });

    const series = chart.addAreaSeries({
        topColor: color + '44',
        bottomColor: color + '05',
        lineColor: color,
        lineWidth: 2,
    });

    // Mock Data Generation
    const data = [];
    let price = basePrice;
    const now = Math.floor(Date.now() / 1000);
    for (let i = 0; i < 50; i++) {
        price += (Math.random() - 0.5) * (basePrice * 0.01);
        data.push({ time: now - (50 - i) * 3600, value: price });
    }
    series.setData(data);
    chart.timeScale().fitContent();
    chartInstances.push(chart);
}


function populateMarketData() {
    const indicesContainer = document.getElementById('markets-indices-container');
    const majorIndices = [
        { name: "S&P 500", value: "5,117.94", change: "+45.21", percent: "+0.89%", up: true },
        { name: "Dow Jones", value: "38,905.66", change: "+125.10", percent: "+0.32%", up: true },
        { name: "Nasdaq", value: "16,177.77", change: "+180.32", percent: "+1.13%", up: true },
        { name: "KOSPI", value: "2,682.45", change: "+12.30", percent: "+0.46%", up: true }
    ];
    if (indicesContainer) {
        indicesContainer.innerHTML = majorIndices.map(idx => `
            <div class="index-card">
                <span class="name">${idx.name}</span>
                <span class="value">${idx.value}</span>
                <span class="change ${idx.up ? 'up' : 'down'}">${idx.change} (${idx.percent})</span>
            </div>
        `).join('');
    }
}

function populateMarketNews() {
    const container = document.getElementById('markets-news-grid');
    if (container) {
        const allArticles = getAllArticles();
        const marketArticles = allArticles.filter(art => art.category === 'Business');
        container.innerHTML = '';
        marketArticles.forEach(art => {
            const artEl = document.createElement('news-article');
            artEl.setAttribute('headline', art.headline); artEl.setAttribute('summary', art.summary); artEl.setAttribute('image', art.image);
            artEl.setAttribute('type', art.type || 'Normal'); artEl.setAttribute('content', art.content); artEl.setAttribute('author', art.author); artEl.setAttribute('date', art.date);
            container.appendChild(artEl);
        });
    }
}

// Theme Management Logic
function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    if (!themeToggle) return;
    const sunIcon = themeToggle.querySelector('.sun-icon');
    const moonIcon = themeToggle.querySelector('.moon-icon');
    const savedTheme = localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcons(savedTheme, sunIcon, moonIcon);
    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcons(newTheme, sunIcon, moonIcon);
    });
}

function updateThemeIcons(theme, sun, moon) {
    if (theme === 'dark') { sun.classList.add('hidden'); moon.classList.remove('hidden'); }
    else { sun.classList.remove('hidden'); moon.classList.add('hidden'); }
}

// Global Initialization
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadExternalArticles();
    populateHomePageCategories();
    setupAdAndViewer();
    const homeBtn = document.querySelector('.nav-home-btn');
    if (homeBtn) { homeBtn.addEventListener('click', (e) => { e.preventDefault(); resetHome(); }); }
    const navLinks = document.querySelectorAll('#main-nav-links a:not(.nav-home-btn)');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const cat = link.getAttribute('data-category');
            const view = link.getAttribute('data-view');
            if (cat) filterByCategory(cat);
            if (view === 'markets') showMarketsView();
        });
    });
    const backBtn = document.getElementById('back-home-btn');
    if (backBtn) { backBtn.addEventListener('click', resetHome); }
    const dateEl = document.getElementById('current-date');
    if (dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.textContent = new Date().toLocaleDateString('en-US', options);
    }
});
