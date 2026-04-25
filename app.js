    // ==========================================
    // GROQ API CONFIGURATION
    // Free API — get your key at console.groq.com
    // Model: llama-3.3-70b-versatile (fast + free)
    // ==========================================
    const GROQ_API_KEY = 'YOUR_GROQ_API_KEY_HERE';
    const GROQ_URL     = 'https://api.groq.com/openai/v1/chat/completions';
    const GROQ_MODEL   = 'llama-3.3-70b-versatile';

    // ==========================================
    // ELEMENT REFERENCES
    // ==========================================
    const generateBtn    = document.getElementById('generateBtn');
    const situationInput = document.getElementById('situationInput');
    const toneSelect     = document.getElementById('toneSelect');
    const errorMsg       = document.getElementById('errorMsg');
    const errorText      = document.getElementById('errorText');
    const loadingSection = document.getElementById('loadingSection');
    const outputSection  = document.getElementById('outputSection');
    const captionsGrid   = document.getElementById('captionsGrid');
    const outputCount    = document.getElementById('outputCount');
    const themeToggle    = document.getElementById('themeToggle');
    const spinnerEmoji   = document.getElementById('spinnerEmoji');
    const tonePills      = document.querySelectorAll('.tone-pill');

    // ==========================================
    // THEME TOGGLE — Dark / Light mode
    // ==========================================
    themeToggle.addEventListener('click', () => {
      const html = document.documentElement;
      const isDark = html.getAttribute('data-theme') === 'dark';
      html.setAttribute('data-theme', isDark ? 'light' : 'dark');
      themeToggle.textContent = isDark ? '🌞' : '🌙';
    });

    // ==========================================
    // TONE PILLS — sync with dropdown
    // ==========================================
    tonePills.forEach(pill => {
      pill.addEventListener('click', () => {
        tonePills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        toneSelect.value = pill.dataset.tone;
      });
    });
    toneSelect.addEventListener('change', () => {
      tonePills.forEach(p => p.classList.toggle('active', p.dataset.tone === toneSelect.value));
    });

    // ==========================================
    // SPINNER EMOJI CYCLE
    // ==========================================
    const memeEmojis = ['🧠','😂','💀','🔥','🤡','🤌','💯','🎭'];
    let emojiInterval = null;
    function startEmojiCycle() {
      let i = 0;
      emojiInterval = setInterval(() => { spinnerEmoji.textContent = memeEmojis[i++ % memeEmojis.length]; }, 400);
    }
    function stopEmojiCycle() { clearInterval(emojiInterval); spinnerEmoji.textContent = '🧠'; }

    // ==========================================
    // RIPPLE EFFECT on button click
    // ==========================================
    generateBtn.addEventListener('click', function(e) {
      const ripple = document.createElement('span');
      ripple.classList.add('ripple');
      const rect = this.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      ripple.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px;`;
      this.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
      generateCaptions();
    });

    // ==========================================
    // INPUT VALIDATION
    // ==========================================
    function validateInput(s) {
      if (!s.trim()) { showError('Please describe a situation before generating captions.'); return false; }
      if (s.trim().length < 5) { showError('Give me a bit more detail! (at least 5 characters)'); return false; }
      hideError(); return true;
    }
    function showError(msg) { errorText.textContent = msg; errorMsg.classList.add('visible'); }
    function hideError() { errorMsg.classList.remove('visible'); }

    // ==========================================
    // LOADING STATE
    // ==========================================
    function setLoading(on) {
      if (on) {
        loadingSection.classList.add('visible');
        outputSection.classList.remove('visible');
        generateBtn.disabled = true;
        generateBtn.innerHTML = '<span class="btn-icon">⏳</span> Generating...';
        startEmojiCycle();
      } else {
        loadingSection.classList.remove('visible');
        generateBtn.disabled = false;
        generateBtn.innerHTML = '<span class="btn-icon">⚡</span> Generate Captions';
        stopEmojiCycle();
      }
    }

    // ==========================================
    // RENDER CAPTION CARDS
    // ==========================================
    function renderCaptions(captions) {
      captionsGrid.innerHTML = '';
      captions.forEach((caption, i) => {
        const card = document.createElement('div');
        card.className = 'caption-card';
        card.style.animationDelay = `${i * 0.1}s`;
        card.innerHTML = `
          <div class="caption-num">${i + 1}</div>
          <p class="caption-text">${escapeHtml(caption)}</p>
          <button class="btn-copy" data-caption="${escapeAttr(caption)}">📋 Copy</button>
        `;
        captionsGrid.appendChild(card);
      });
      captionsGrid.querySelectorAll('.btn-copy').forEach(b => b.addEventListener('click', handleCopy));
      outputCount.textContent = `${captions.length} captions`;
      outputSection.classList.add('visible');
    }

    // ==========================================
    // COPY BUTTON HANDLER
    // ==========================================
    async function handleCopy(e) {
      const btn = e.currentTarget;
      const text = btn.dataset.caption;
      try { await navigator.clipboard.writeText(text); }
      catch {
        const el = document.createElement('textarea');
        el.value = text; document.body.appendChild(el);
        el.select(); document.execCommand('copy');
        document.body.removeChild(el);
      }
      btn.textContent = '✅ Copied!';
      btn.classList.add('copied');
      setTimeout(() => { btn.innerHTML = '📋 Copy'; btn.classList.remove('copied'); }, 2000);
    }

    // ==========================================
    // XSS PROTECTION
    // ==========================================
    function escapeHtml(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
    function escapeAttr(s) { return s.replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }

    // ==========================================
    // MAIN — Call Groq API
    // Groq uses OpenAI-compatible format
    // ==========================================
    async function generateCaptions() {
      const situation = situationInput.value;
      const tone = toneSelect.value;

      if (!validateInput(situation)) return;
      setLoading(true);

      // System prompt — instructs the model to act as a meme generator
      // and return a clean JSON array of 5 captions
      const systemPrompt = `You are a meme caption generator. Generate 5 short, funny, and relatable meme captions based on the given situation and tone. Keep each caption under 12 words. Be creative, witty, and non-repetitive. Return ONLY a raw JSON array of exactly 5 strings. No markdown, no explanation, no extra text. Example: ["Caption one","Caption two","Caption three","Caption four","Caption five"]`;

      const userMessage = `Situation: ${situation}\nTone: ${tone}`;

      try {
        // Call Groq API — OpenAI-compatible endpoint
        const response = await fetch(GROQ_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${GROQ_API_KEY}`   // Groq uses Bearer token auth
          },
          body: JSON.stringify({
            model: GROQ_MODEL,
            messages: [
              { role: 'system', content: systemPrompt },  // System prompt sets behavior
              { role: 'user',   content: userMessage }    // User sends the situation
            ],
            temperature: 0.9,     // Higher = more creative and varied captions
            max_tokens: 500       // Enough for 5 short captions
          })
        });

        // Handle HTTP errors from Groq
        if (!response.ok) {
          const err = await response.json().catch(() => ({}));
          throw new Error(err?.error?.message || `Groq API error ${response.status}`);
        }

        const data = await response.json();

        // Extract text — Groq uses OpenAI format: choices[0].message.content
        const rawText = data?.choices?.[0]?.message?.content;
        if (!rawText) throw new Error('No response from Groq. Please try again.');

        // Strip any accidental markdown fences and parse JSON
        const cleaned = rawText.replace(/```json|```/g, '').trim();
        const captions = JSON.parse(cleaned);

        if (!Array.isArray(captions) || captions.length === 0) {
          throw new Error('Unexpected response format. Please try again.');
        }

        // Success!
        setLoading(false);
        renderCaptions(captions.slice(0, 5));

      } catch (err) {
        setLoading(false);
        console.error('Groq API error:', err);
        showError(`Error: ${err.message || 'Something went wrong. Please try again.'}`);
      }
    }

    // Keyboard shortcut: Ctrl/Cmd + Enter
    situationInput.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') generateCaptions();
      hideError();
    });
    situationInput.addEventListener('input', hideError);
