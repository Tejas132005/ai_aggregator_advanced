(function () {
    'use strict';

    const API_BASE = 'http://localhost:8000';

    const chatPrompt = document.getElementById('chat-prompt');
    const submitBtn = document.getElementById('submit-btn');
    const messageFeed = document.getElementById('message-feed');
    const historyList = document.getElementById('history-list');
    const newChatBtn = document.getElementById('new-chat-btn');

    let currentConversationId = null;
    let isSubmitting = false;

    // ========== HELPERS ==========

    const getSelectedModels = () => {
        const models = [];
        if (document.getElementById('model-llama').checked) models.push('llama');
        if (document.getElementById('model-gemma').checked) models.push('gemma');
        if (document.getElementById('model-groq').checked) models.push('groq');
        return models;
    };

    const setLoading = (loading) => {
        isSubmitting = loading;
        chatPrompt.disabled = loading;
        submitBtn.disabled = loading;
        submitBtn.innerHTML = loading
            ? '<span class="spinner-border spinner-border-sm"></span>'
            : '<i class="bi bi-arrow-up"></i>';
    };

    const clearEmptyState = () => {
        const el = document.getElementById('empty-state');
        if (el) el.remove();
    };

    const showEmptyState = () => {
        messageFeed.innerHTML = `
            <div id="empty-state" class="text-center my-auto opacity-50">
                <i class="bi bi-chat-dots display-1 mb-3"></i>
                <h2>How can I help you today?</h2>
                <p>Select multiple models to compare their perspectives in one turn.</p>
            </div>
        `;
    };

    // ========== RENDERING ==========

    const renderMessageTurn = (promptText, responses, errors) => {
        clearEmptyState();

        const turn = document.createElement('div');
        turn.className = 'message-turn d-flex flex-column mb-4 max-width-800 w-100 mx-auto';

        // User bubble
        const userBubble = document.createElement('div');
        userBubble.className = 'user-message message-bubble p-3 align-self-end mb-3 rounded-4';
        userBubble.textContent = promptText;
        turn.appendChild(userBubble);

        // AI response area
        const aiArea = document.createElement('div');
        aiArea.className = 'ai-message d-flex flex-column mb-2';

        const modelKeys = Object.keys(responses);
        if (modelKeys.length > 0) {
            // Store data for tab switching
            aiArea.dataset.responses = JSON.stringify(responses);
            aiArea.dataset.errors = JSON.stringify(errors);

            // Tabs
            const tabs = document.createElement('div');
            tabs.className = 'model-tabs d-flex gap-2 mb-2';
            modelKeys.forEach((key, i) => {
                const tab = document.createElement('button');
                tab.type = 'button';
                tab.className = 'btn btn-tab btn-sm' + (i === 0 ? ' active' : '');
                tab.textContent = key.charAt(0).toUpperCase() + key.slice(1);
                tab.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    switchTab(aiArea, key);
                });
                tabs.appendChild(tab);
            });
            aiArea.appendChild(tabs);

            // Response content
            const box = document.createElement('div');
            box.className = 'response-box';
            showModelResponse(box, responses[modelKeys[0]], errors[modelKeys[0]]);
            aiArea.appendChild(box);
        }

        turn.appendChild(aiArea);
        messageFeed.appendChild(turn);
        messageFeed.scrollTop = messageFeed.scrollHeight;
    };

    const switchTab = (container, modelKey) => {
        const responses = JSON.parse(container.dataset.responses);
        const errors = JSON.parse(container.dataset.errors);
        const box = container.querySelector('.response-box');

        container.querySelectorAll('.btn-tab').forEach(t => {
            t.classList.toggle('active', t.textContent.toLowerCase() === modelKey);
        });

        showModelResponse(box, responses[modelKey], errors[modelKey]);
    };

    const showModelResponse = (box, content, error) => {
        if (error) {
            box.innerHTML = '<span class="text-danger"><i class="bi bi-exclamation-triangle me-2"></i>' + error + '</span>';
        } else {
            box.textContent = content || 'No response received.';
        }
    };

    const showThinking = () => {
        clearEmptyState();
        const el = document.createElement('div');
        el.id = 'chat-loader';
        el.className = 'text-center my-4 opacity-50 max-width-800 w-100 mx-auto';
        el.innerHTML = '<div class="spinner-border spinner-border-sm text-primary me-2"></div><span class="small">AI is thinking...</span>';
        messageFeed.appendChild(el);
        messageFeed.scrollTop = messageFeed.scrollHeight;
    };

    const hideThinking = () => {
        const el = document.getElementById('chat-loader');
        if (el) el.remove();
    };

    // ========== LOCAL HIDE (CLIENT-SIDE DELETE) ==========

    const getHiddenIds = () => {
        try { return JSON.parse(localStorage.getItem('hidden_conversations') || '[]'); }
        catch { return []; }
    };

    const hideConversation = (id) => {
        const hidden = getHiddenIds();
        if (!hidden.includes(id)) {
            hidden.push(id);
            localStorage.setItem('hidden_conversations', JSON.stringify(hidden));
        }
        if (currentConversationId === id) {
            currentConversationId = null;
            showEmptyState();
        }
        loadConversations();
    };

    // Expose for inline onclick in dropdown
    window._hideConv = hideConversation;

    // ========== API ==========

    const loadConversations = async () => {
        try {
            const res = await fetch(API_BASE + '/conversations');
            if (!res.ok) return;
            const data = await res.json();
            const hidden = getHiddenIds();

            historyList.innerHTML = '';
            const visible = data.filter(c => !hidden.includes(c.id));

            if (visible.length === 0) {
                historyList.innerHTML = '<div class="text-center p-5 opacity-25">No history yet</div>';
                return;
            }

            visible.forEach(conv => {
                const item = document.createElement('div');
                item.className = 'history-item d-flex align-items-center justify-content-between' +
                    (conv.id === currentConversationId ? ' active' : '');

                const label = document.createElement('span');
                label.className = 'flex-grow-1 text-truncate me-2 click-target';
                label.innerHTML = '<i class="bi bi-chat-left-text me-2"></i>' + conv.title;
                label.addEventListener('click', () => loadConversation(conv.id));
                item.appendChild(label);

                const menu = document.createElement('div');
                menu.className = 'dropdown';
                menu.innerHTML = `
                    <button type="button" class="btn btn-sm btn-link text-secondary p-0 shadow-none" data-bs-toggle="dropdown" aria-expanded="false">
                        <i class="bi bi-three-dots-vertical"></i>
                    </button>
                    <ul class="dropdown-menu dropdown-menu-dark dropdown-menu-end">
                        <li><button type="button" class="dropdown-item text-danger" onclick="event.stopPropagation(); window._hideConv(${conv.id});">
                            <i class="bi bi-trash me-2"></i>Delete
                        </button></li>
                    </ul>
                `;
                item.appendChild(menu);
                historyList.appendChild(item);
            });
        } catch (e) {
            console.error('Failed to load conversations:', e);
        }
    };

    const loadConversation = async (id) => {
        currentConversationId = id;
        messageFeed.innerHTML = '';

        try {
            const res = await fetch(API_BASE + '/conversations/' + id);
            if (!res.ok) throw new Error('Not found');
            const data = await res.json();

            // Group messages by prompt
            const turns = {};
            const order = [];
            data.messages.forEach(msg => {
                if (!turns[msg.prompt]) {
                    turns[msg.prompt] = { responses: {}, errors: {} };
                    order.push(msg.prompt);
                }
                turns[msg.prompt].responses[msg.model_name] = msg.response;
                turns[msg.prompt].errors[msg.model_name] = msg.error;
            });

            order.forEach(prompt => {
                renderMessageTurn(prompt, turns[prompt].responses, turns[prompt].errors);
            });

            loadConversations();
        } catch (e) {
            console.error('Failed to load conversation:', e);
        }
    };

    const submitChat = async () => {
        if (isSubmitting) return;

        const prompt = chatPrompt.value.trim();
        const models = getSelectedModels();

        if (!prompt) return;
        if (models.length === 0) {
            alert('Please select at least one model.');
            return;
        }

        setLoading(true);
        showThinking();

        try {
            const res = await fetch(API_BASE + '/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: prompt,
                    models: models,
                    conversation_id: currentConversationId
                })
            });

            hideThinking();

            if (!res.ok) {
                const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
                throw new Error(err.detail || 'Request failed');
            }

            const data = await res.json();

            if (!currentConversationId) {
                currentConversationId = data.conversation_id;
            }

            renderMessageTurn(prompt, data.responses, data.errors);
            chatPrompt.value = '';
            loadConversations();
        } catch (e) {
            hideThinking();
            console.error('Chat error:', e);
            alert('Failed: ' + e.message);
        } finally {
            setLoading(false);
        }
    };

    // ========== EVENT LISTENERS ==========

    submitBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        submitChat();
        return false;
    });

    chatPrompt.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            e.stopPropagation();
            submitChat();
            return false;
        }
    });

    newChatBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        currentConversationId = null;
        showEmptyState();
        chatPrompt.value = '';
        loadConversations();
        return false;
    });

    // ========== INIT ==========
    loadConversations();

})();
