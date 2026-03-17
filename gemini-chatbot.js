// Replace with your Groq API keys for ultra-fast, "Unlimited" use
const GROQ_KEYS = [
    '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'
];

let currentKeyIndex = 0;

function getActiveKey() {
    const key = GROQ_KEYS[currentKeyIndex];
    return key ? key.trim() : '';
}

function rotateKey() {
    if (GROQ_KEYS.length <= 1) return;
    currentKeyIndex = (currentKeyIndex + 1) % GROQ_KEYS.length;
    console.log(`Rotating to Groq Key #${currentKeyIndex + 1}`);
}

// Keep function names the same so main.js doesn't break
function answerFAQ() {
    const questionInput = document.getElementById('faqQuestion');
    const resultBox = document.getElementById('faqResult');
    const answerEng = document.getElementById('faqAnswerEnglish');
    const answerHin = document.getElementById('faqAnswerHindi');
    const answerMar = document.getElementById('faqAnswerMarathi');

    if (!questionInput || !resultBox || !answerEng) return;

    const question = questionInput.value.trim();
    if (!question) {
        alert('Please enter a question!');
        return;
    }

    resultBox.style.display = 'block';
    const loadingHtml = '<div style="text-align: center; padding: 20px;"><i class="fas fa-spinner fa-spin"></i> Researching...</div>';
    answerEng.innerHTML = loadingHtml;
    answerHin.innerHTML = loadingHtml;
    answerMar.innerHTML = loadingHtml;

    callGroqAPI(question, answerEng, answerHin, answerMar, resultBox);
}

async function callGroqAPI(question, answerEng, answerHin, answerMar, resultBox) {
    if (getActiveKey().includes('PASTE_YOUR')) {
        showLocalAnswer(question, answerEng, resultBox);
        return;
    }

    const prompt = `
        You are LawSathi, an Indian Legal Encyclopedia. 
        Answer the following question in detail but simple language.
        Provide the answer in English, Hindi, and Marathi.
        
        Question: ${question}
        
        Format your response ONLY as this JSON object:
        {
            "english": "Detailed answer in English...",
            "hindi": "हिंदी में विस्तृत उत्तर...",
            "marathi": "मराठीत तपशीलवार उत्तर..."
        }
    `;

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${getActiveKey()}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: [
                    { role: "system", content: "You are a legal expert that only outputs JSON." },
                    { role: "user", content: prompt }
                ],
                response_format: { type: "json_object" },
                temperature: 0.5
            })
        });

        const data = await response.json();

        if (!response.ok) {
            if (response.status === 429) {
                rotateKey();
                return callGroqAPI(question, answerEng, answerHin, answerMar, resultBox); // Retry with next key
            }
            throw new Error(data.error?.message || 'Groq API Error');
        }

        if (data.choices && data.choices[0] && data.choices[0].message) {
            const results = JSON.parse(data.choices[0].message.content);
            answerEng.innerHTML = '<div style="line-height: 1.8; color: #333;">' + results.english.replace(/\n/g, '<br>') + '</div>';
            answerHin.innerHTML = '<div style="line-height: 1.8; color: #333;">' + results.hindi.replace(/\n/g, '<br>') + '</div>';
            answerMar.innerHTML = '<div style="line-height: 1.8; color: #333;">' + results.marathi.replace(/\n/g, '<br>') + '</div>';

            const helplines = getHelplines(question);
            displayHelplines(helplines);
            return;
        }
    } catch (error) {
        console.error('Groq Error:', error);
    }

    showLocalAnswer(question, answerEng, resultBox);
}

// Document Analysis via Groq
async function getAIAnalysis(text) {
    if (getActiveKey().includes('PASTE_YOUR')) {
        throw new Error('MISSING_API_KEY');
    }

    const prompt = `
        You are a legal expert specializing in Indian law. 
        Analyze this legal document text and provide:
        1. A very simple English summary (approx 2 sentences).
        2. A very simple Hindi translation.
        3. A very simple Marathi translation.
        4. Detect relevant Indian Legal Sections.

        Format your response ONLY as this JSON object (no other text):
        {
            "english": "...",
            "hindi": "...",
            "marathi": "...",
            "sections": [
                {"code": "...", "name": "Detailed name of section"}
            ]
        }
        Document Text: ${text}
    `;

    // Try all keys for a single attempt
    for (let attempt = 0; attempt < GROQ_KEYS.length; attempt++) {
        try {
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${getActiveKey()}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: "llama-3.3-70b-versatile",
                    messages: [
                        { role: "system", content: "You are a JSON-only response assistant." },
                        { role: "user", content: prompt }
                    ],
                    response_format: { type: "json_object" },
                    temperature: 0.2
                })
            });

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 429) {
                    rotateKey();
                    continue; // Try next key
                }
                throw new Error(data.error?.message || 'Groq API Error');
            }

            if (data.choices && data.choices[0] && data.choices[0].message) {
                const resultText = data.choices[0].message.content;
                return JSON.parse(resultText);
            }
        } catch (error) {
            console.warn(`Attempt failed with Key #${currentKeyIndex + 1}:`, error.message);
            rotateKey();
        }
    }

    throw new Error('All Groq keys failed or rate-limited. Please check your Groq Dashboard.');
}

// Universal Section Explanation via Groq
async function getSectionExplanation(sectionQuery) {
    if (getActiveKey().includes('PASTE_YOUR')) {
        throw new Error('MISSING_API_KEY');
    }

    const prompt = `
        You are LawSathi, an Indian Legal Encyclopedia. 
        Explain the legal section/law: "${sectionQuery}"
        
        Provide the following details:
        1. English Explanation (Simple)
        2. When it applies
        3. Punishment/Penalty
        4. Rights of the citizen
        5. Real-life example
        
        Provide high-quality translations in Hindi and Marathi for every field below.
        
        Format your response ONLY as this JSON object (No Markdown, no extra text, pure JSON):
        {
            "code": "${sectionQuery}",
            "title": "Title of the Section",
            "englishExplanation": "...",
            "whenApplies": "...",
            "punishment": "...",
            "yourRights": "...",
            "example": "...",
            "hindiExplanation": "...",
            "whenApplesHindi": "...",
            "punishmentHindi": "...",
            "yourRightsHindi": "...",
            "exampleHindi": "...",
            "marathiExplanation": "...",
            "whenApplesMarathi": "...",
            "punishmentMarathi": "...",
            "yourRightsMarathi": "...",
            "exampleMarathi": "..."
        }
    `;

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${getActiveKey()}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: [
                    { role: "system", content: "You are a legal expert that only outputs JSON." },
                    { role: "user", content: prompt }
                ],
                response_format: { type: "json_object" },
                temperature: 0.1
            })
        });

        const data = await response.json();
        if (data.choices && data.choices[0] && data.choices[0].message) {
            return JSON.parse(data.choices[0].message.content);
        }
        throw new Error('Could not parse AI response');
    } catch (error) {
        console.error('Groq Section Error:', error);
        throw error;
    }
}

// --- Supporting Functions (Kept for compatibility) ---

function showLocalAnswer(question, answerDiv, resultBox) {
    const q = question.toLowerCase();
    let answer = `
        <h4>Legal Help</h4>
        <p>I am having trouble connecting to the AI, but here is some general help:</p>
        <p>For most legal issues in India, you should gather your documents and contact your nearest Legal Services Authority for free advice.</p>
    `;

    if (q.includes('fir')) {
        answer = `<h4>How to File FIR</h4><p>Go to your nearest police station. Police MUST register your complaint for cognizable offenses. FIR is FREE.</p>`;
    } else if (q.includes('domestic')) {
        answer = `<h4>Domestic Violence</h4><p>Call 1091 (Women Helpline) immediately. You have the right to safety and protection.</p>`;
    }

    answerDiv.innerHTML = '<div style="line-height: 1.8; color: #333;">' + answer + '</div>';
    displayHelplines(getHelplines(question));
}

function getHelplines(question) {
    const q = question.toLowerCase();
    if (q.includes('woman') || q.includes('violence')) return [{ name: 'Women Helpline', number: '1091' }, { name: 'Domestic Violence', number: '181' }];
    return [{ name: 'National Legal Services', number: '1800-180-1111' }, { name: 'Police', number: '100' }];
}

function displayHelplines(helplines) {
    const helplineBox = document.getElementById('faqHelpline');
    const helplineList = document.getElementById('helplineList');
    if (!helplineBox || !helplineList) return;
    helplineBox.style.display = 'block';
    helplineList.innerHTML = '';
    helplines.forEach(h => {
        const li = document.createElement('li');
        li.style.marginBottom = '10px'; li.style.padding = '10px';
        li.style.backgroundColor = 'white'; li.style.borderRadius = '5px';
        li.innerHTML = `<strong>${h.name}</strong><br><span style="color: #e74c3c; font-weight: bold;">📞 ${h.number}</span>`;
        helplineList.appendChild(li);
    });
}

function quickFAQ(question) {
    document.getElementById('faqQuestion').value = question;
    answerFAQ();
    document.getElementById('faq').scrollIntoView({ behavior: 'smooth' });
}

function scrollToSection(id) {
    document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
}

console.log('⚡ Groq-Powered AI Engine loaded');