// translate.js — Translasi format Anthropic Messages <-> OpenAI Chat Completions
// (+ Responses API dasar). Hanya modul bawaan Node.js.
// Keterbatasan (lihat README): thinking blocks dan cache_control dihapus,
// streaming tool-use diterjemahkan best-effort (tool_use lengkap dikirim di akhir
// stream, bukan inkremental), gambar URL http diteruskan apa adanya.

'use strict';

// ---------------------------------------------------------------------------
// Util
// ---------------------------------------------------------------------------

function anthropicTextOfSystem(system) {
  if (!system) return '';
  if (typeof system === 'string') return system;
  if (Array.isArray(system)) {
    return system.filter((b) => b && b.type === 'text').map((b) => b.text || '').join('\n\n');
  }
  return '';
}

function toolResultContent(block) {
  const c = block.content;
  if (c == null) return '';
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) {
    return c.map((p) => (typeof p === 'string' ? p : p.text || JSON.stringify(p))).join('\n');
  }
  return JSON.stringify(c);
}

function anthropicImageToOpenAI(block) {
  const src = block.source || {};
  if (src.type === 'base64') {
    return { type: 'image_url', image_url: { url: `data:${src.media_type || 'image/png'};base64,${src.data || ''}` } };
  }
  if (src.type === 'url') {
    return { type: 'image_url', image_url: { url: src.url } };
  }
  return null;
}

function openAIImageToAnthropic(imageUrl) {
  const url = (imageUrl && imageUrl.url) || '';
  const m = url.match(/^data:([^;]+);base64,(.+)$/);
  if (m) {
    return { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } };
  }
  // URL http(s) diteruskan sebagai source url (didukung API Anthropic terbaru).
  return { type: 'image', source: { type: 'url', url } };
}

function anthropicToolChoiceToOpenAI(tc) {
  if (!tc) return undefined;
  if (typeof tc === 'string') return tc;
  if (tc.type === 'auto') return 'auto';
  if (tc.type === 'any') return 'required';
  if (tc.type === 'none') return 'none';
  if (tc.type === 'tool' && tc.name) return { type: 'function', function: { name: tc.name } };
  return 'auto';
}

function openAIToolChoiceToAnthropic(tc) {
  if (!tc) return undefined;
  if (tc === 'auto') return { type: 'auto' };
  if (tc === 'none') return { type: 'none' };
  if (tc === 'required') return { type: 'any' };
  if (typeof tc === 'object' && tc.type === 'function' && tc.function && tc.function.name) {
    return { type: 'tool', name: tc.function.name };
  }
  return { type: 'auto' };
}

// ---------------------------------------------------------------------------
// Request: Anthropic -> OpenAI Chat Completions
// ---------------------------------------------------------------------------

function anthropicToOpenAI(req) {
  const out = { model: req.model, messages: [] };
  if (req.stream) out.stream = true;
  if (req.stream && req.stream_options) out.stream_options = req.stream_options;

  const sys = anthropicTextOfSystem(req.system);
  if (sys) out.messages.push({ role: 'system', content: sys });

  for (const m of req.messages || []) {
    const blocks = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : (m.content || []);
    const textParts = [];
    const imageParts = [];
    const toolCalls = [];
    const toolResults = [];
    for (const b of blocks) {
      if (!b || typeof b !== 'object') continue;
      if (b.type === 'text') textParts.push(b.text || '');
      else if (b.type === 'image') {
        const p = anthropicImageToOpenAI(b);
        if (p) imageParts.push(p);
      } else if (b.type === 'tool_use') {
        toolCalls.push({
          id: b.id,
          type: 'function',
          function: { name: b.name, arguments: JSON.stringify(b.input || {}) },
        });
      } else if (b.type === 'tool_result') {
        toolResults.push({
          role: 'tool',
          tool_call_id: b.tool_use_id,
          content: toolResultContent(b),
        });
      }
      // thinking / redacted_thinking / lainnya: dihapus (lihat README).
    }

    if (m.role === 'assistant') {
      const msg = { role: 'assistant' };
      const parts = [...textParts.map((t) => ({ type: 'text', text: t })), ...imageParts];
      msg.content = parts.length === 0 ? null : (parts.length === 1 && parts[0].type === 'text' ? parts[0].text : parts);
      if (toolCalls.length) msg.tool_calls = toolCalls;
      out.messages.push(msg);
    } else {
      const parts = [...textParts.map((t) => ({ type: 'text', text: t })), ...imageParts];
      if (parts.length) {
        out.messages.push({ role: 'user', content: parts.length === 1 && parts[0].type === 'text' ? parts[0].text : parts });
      }
      for (const tr of toolResults) out.messages.push(tr);
    }
  }

  if (req.max_tokens != null) out.max_tokens = req.max_tokens;
  if (req.temperature != null) out.temperature = req.temperature;
  if (req.top_p != null) out.top_p = req.top_p;
  if (req.stop_sequences) out.stop = req.stop_sequences;
  if (Array.isArray(req.tools) && req.tools.length) {
    out.tools = req.tools.map((t) => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description || '',
        parameters: t.input_schema || { type: 'object', properties: {} },
      },
    }));
  }
  if (req.tool_choice) {
    const tc = anthropicToolChoiceToOpenAI(req.tool_choice);
    if (tc !== undefined) out.tool_choice = tc;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Request: OpenAI Chat Completions -> Anthropic Messages
// ---------------------------------------------------------------------------

function openAIToAnthropic(req) {
  const out = { model: req.model, messages: [] };
  if (req.stream) out.stream = true;

  const sysParts = [];
  for (const m of req.messages || []) {
    if (m.role === 'system') {
      if (typeof m.content === 'string') sysParts.push(m.content);
      else if (Array.isArray(m.content)) {
        sysParts.push(m.content.filter((p) => p.type === 'text').map((p) => p.text || '').join(''));
      }
      continue;
    }
    if (m.role === 'tool') {
      out.messages.push({
        role: 'user',
        content: [{
          type: 'tool_result',
          tool_use_id: m.tool_call_id,
          content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content ?? ''),
        }],
      });
      continue;
    }
    const blocks = [];
    const content = m.content;
    if (typeof content === 'string') {
      if (content) blocks.push({ type: 'text', text: content });
    } else if (Array.isArray(content)) {
      for (const p of content) {
        if (p.type === 'text') blocks.push({ type: 'text', text: p.text || '' });
        else if (p.type === 'image_url') blocks.push(openAIImageToAnthropic(p.image_url));
      }
    }
    if (Array.isArray(m.tool_calls)) {
      for (const tc of m.tool_calls) {
        let input = {};
        try { input = JSON.parse(tc.function.arguments || '{}'); }
        catch { input = { _raw: tc.function.arguments || '' }; }
        blocks.push({ type: 'tool_use', id: tc.id, name: tc.function.name, input });
      }
    }
    out.messages.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: blocks });
  }

  if (sysParts.length) out.system = sysParts.join('\n\n');
  // Anthropic mewajibkan max_tokens — beri default bila client OpenAI tidak mengirim.
  out.max_tokens = req.max_tokens != null ? req.max_tokens : 4096;
  if (req.temperature != null) out.temperature = req.temperature;
  if (req.top_p != null) out.top_p = req.top_p;
  if (req.stop) out.stop_sequences = Array.isArray(req.stop) ? req.stop : [req.stop];
  if (Array.isArray(req.tools) && req.tools.length) {
    out.tools = req.tools.map((t) => ({
      name: t.function.name,
      description: t.function.description || '',
      input_schema: t.function.parameters || { type: 'object', properties: {} },
    }));
  }
  if (req.tool_choice) {
    const tc = openAIToolChoiceToAnthropic(req.tool_choice);
    if (tc !== undefined) out.tool_choice = tc;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Request: OpenAI Responses -> pesan chat (bentuk umum), lalu diterjemahkan
// ---------------------------------------------------------------------------

function responsesInputToMessages(input, instructions) {
  const messages = [];
  if (instructions) messages.push({ role: 'system', content: instructions });
  if (typeof input === 'string') {
    messages.push({ role: 'user', content: input });
    return messages;
  }
  if (Array.isArray(input)) {
    for (const item of input) {
      if (!item || typeof item !== 'object') continue;
      if (item.type === 'function_call_output') {
        messages.push({ role: 'tool', tool_call_id: item.call_id, content: typeof item.output === 'string' ? item.output : JSON.stringify(item.output ?? '') });
        continue;
      }
      if (item.type === 'message' || item.role) {
        const role = item.role || 'user';
        const c = item.content;
        if (typeof c === 'string') { messages.push({ role, content: c }); continue; }
        if (Array.isArray(c)) {
          const text = c.filter((p) => p.type === 'input_text' || p.type === 'output_text' || p.type === 'text')
            .map((p) => p.text || '').join('');
          messages.push({ role, content: text });
        }
      }
    }
  }
  return messages;
}

function responsesToOpenAIChat(req) {
  const out = {
    model: req.model,
    messages: responsesInputToMessages(req.input, req.instructions),
    stream: !!req.stream,
  };
  if (req.max_output_tokens != null) out.max_tokens = req.max_output_tokens;
  if (req.temperature != null) out.temperature = req.temperature;
  if (req.top_p != null) out.top_p = req.top_p;
  if (Array.isArray(req.tools) && req.tools.length) {
    out.tools = req.tools.filter((t) => t.type === 'function').map((t) => ({
      type: 'function',
      function: { name: t.name, description: t.description || '', parameters: t.parameters || { type: 'object', properties: {} } },
    }));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Response: OpenAI Chat -> Anthropic Messages
// ---------------------------------------------------------------------------

function openAIChatToAnthropic(res, fallbackModel) {
  const choice = (res.choices && res.choices[0]) || {};
  const msg = choice.message || {};
  const content = [];
  const text = typeof msg.content === 'string' ? msg.content
    : Array.isArray(msg.content) ? msg.content.filter((p) => p.type === 'text').map((p) => p.text || '').join('') : '';
  if (text) content.push({ type: 'text', text });
  if (Array.isArray(msg.tool_calls)) {
    for (const tc of msg.tool_calls) {
      let input = {};
      try { input = JSON.parse(tc.function.arguments || '{}'); } catch { input = { _raw: tc.function.arguments || '' }; }
      content.push({ type: 'tool_use', id: tc.id, name: tc.function.name, input });
    }
  }
  const finish = choice.finish_reason;
  const stopReason = finish === 'tool_calls' ? 'tool_use' : finish === 'length' ? 'max_tokens' : finish === 'content_filter' ? 'end_turn' : 'end_turn';
  const usage = res.usage || {};
  return {
    id: res.id || `msg_${Date.now()}`,
    type: 'message',
    role: 'assistant',
    model: res.model || fallbackModel || '',
    content,
    stop_reason: stopReason,
    stop_sequence: null,
    usage: {
      input_tokens: usage.prompt_tokens || 0,
      output_tokens: usage.completion_tokens || 0,
    },
  };
}

// ---------------------------------------------------------------------------
// Response: Anthropic Messages -> OpenAI Chat
// ---------------------------------------------------------------------------

function anthropicToOpenAIChat(res, fallbackModel) {
  const blocks = res.content || [];
  const textParts = [];
  const toolCalls = [];
  for (const b of blocks) {
    if (b.type === 'text') textParts.push(b.text || '');
    else if (b.type === 'tool_use') {
      toolCalls.push({
        id: b.id,
        type: 'function',
        function: { name: b.name, arguments: JSON.stringify(b.input || {}) },
      });
    }
  }
  const msg = { role: 'assistant', content: textParts.join('') || null };
  if (toolCalls.length) msg.tool_calls = toolCalls;
  const finish = res.stop_reason === 'tool_use' ? 'tool_calls' : res.stop_reason === 'max_tokens' ? 'length' : 'stop';
  const usage = res.usage || {};
  return {
    id: res.id || `chatcmpl-${Date.now()}`,
    object: 'chat.completion',
    created: Math.floor(Date.now() / 1000),
    model: res.model || fallbackModel || '',
    choices: [{ index: 0, message: msg, finish_reason: finish }],
    usage: {
      prompt_tokens: usage.input_tokens || 0,
      completion_tokens: usage.output_tokens || 0,
      total_tokens: (usage.input_tokens || 0) + (usage.output_tokens || 0),
    },
  };
}

// ---------------------------------------------------------------------------
// Response: Chat/Anthropic -> OpenAI Responses (format keluaran)
// ---------------------------------------------------------------------------

function chatToResponses(chatRes, model) {
  const choice = (chatRes.choices && chatRes.choices[0]) || {};
  const msg = choice.message || {};
  const text = typeof msg.content === 'string' ? msg.content
    : Array.isArray(msg.content) ? msg.content.filter((p) => p.type === 'text').map((p) => p.text || '').join('') : '';
  const usage = chatRes.usage || {};
  return {
    id: chatRes.id || `resp_${Date.now()}`,
    object: 'response',
    created_at: chatRes.created || Math.floor(Date.now() / 1000),
    status: 'completed',
    model: chatRes.model || model || '',
    output: [{
      type: 'message',
      id: `msg_${Date.now()}`,
      status: 'completed',
      role: 'assistant',
      content: [{ type: 'output_text', text, annotations: [] }],
    }],
    usage: {
      input_tokens: usage.prompt_tokens || 0,
      output_tokens: usage.completion_tokens || 0,
      total_tokens: usage.total_tokens || 0,
    },
  };
}

function anthropicToResponses(anthropicRes, model) {
  const text = (anthropicRes.content || []).filter((b) => b.type === 'text').map((b) => b.text || '').join('');
  const usage = anthropicRes.usage || {};
  return {
    id: anthropicRes.id || `resp_${Date.now()}`,
    object: 'response',
    created_at: Math.floor(Date.now() / 1000),
    status: 'completed',
    model: anthropicRes.model || model || '',
    output: [{
      type: 'message',
      id: `msg_${Date.now()}`,
      status: 'completed',
      role: 'assistant',
      content: [{ type: 'output_text', text, annotations: [] }],
    }],
    usage: {
      input_tokens: usage.input_tokens || 0,
      output_tokens: usage.output_tokens || 0,
      total_tokens: (usage.input_tokens || 0) + (usage.output_tokens || 0),
    },
  };
}

// ---------------------------------------------------------------------------
// Streaming: OpenAI chunk -> event Anthropic (stateful)
// ---------------------------------------------------------------------------

class OpenAIStreamToAnthropic {
  constructor(model) {
    this.model = model;
    this.started = false;
    this.textOpen = false;
    this.blockIndex = 0;
    this.toolCalls = new Map(); // index -> {id, name, args}
    this.toolBlocks = []; // {index, id, name}
    this.usage = null;
    this.finishReason = null;
  }

  feed(chunk) {
    const out = [];
    const choice = (chunk.choices && chunk.choices[0]) || {};
    const delta = choice.delta || {};
    if (chunk.usage) this.usage = chunk.usage;
    if (choice.finish_reason) this.finishReason = choice.finish_reason;

    if (!this.started) {
      this.started = true;
      out.push({ event: 'message_start', data: { type: 'message_start', message: { id: chunk.id || `msg_${Date.now()}`, type: 'message', role: 'assistant', model: chunk.model || this.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 0, output_tokens: 0 } } } });
    }
    if (delta.role && !this.textOpen && delta.content) {
      // role saja tanpa konten: belum buka blok
    }
    if (typeof delta.content === 'string' && delta.content) {
      if (!this.textOpen) {
        this.textOpen = true;
        out.push({ event: 'content_block_start', data: { type: 'content_block_start', index: this.blockIndex, content_block: { type: 'text', text: '' } } });
      }
      out.push({ event: 'content_block_delta', data: { type: 'content_block_delta', index: this.blockIndex, delta: { type: 'text_delta', text: delta.content } } });
    }
    if (Array.isArray(delta.tool_calls)) {
      for (const tc of delta.tool_calls) {
        const idx = tc.index ?? 0;
        const cur = this.toolCalls.get(idx) || { id: tc.id || '', name: '', args: '' };
        if (tc.id) cur.id = tc.id;
        if (tc.function) {
          if (tc.function.name) cur.name = tc.function.name;
          if (tc.function.arguments) cur.args += tc.function.arguments;
        }
        this.toolCalls.set(idx, cur);
      }
    }
    if (choice.finish_reason) {
      if (this.textOpen) {
        out.push({ event: 'content_block_stop', data: { type: 'content_block_stop', index: this.blockIndex } });
        this.textOpen = false;
        this.blockIndex += 1;
      }
      // tool_use dikirim lengkap di akhir stream (best-effort, lihat README)
      for (const [, tc] of [...this.toolCalls.entries()].sort((a, b) => a[0] - b[0])) {
        let input = {};
        try { input = JSON.parse(tc.args || '{}'); } catch { input = { _raw: tc.args }; }
        const idx = this.blockIndex;
        out.push({ event: 'content_block_start', data: { type: 'content_block_start', index: idx, content_block: { type: 'tool_use', id: tc.id, name: tc.name, input: {} } } });
        out.push({ event: 'content_block_delta', data: { type: 'content_block_delta', index: idx, delta: { type: 'input_json_delta', partial_json: tc.args || '{}' } } });
        out.push({ event: 'content_block_stop', data: { type: 'content_block_stop', index: idx } });
        this.blockIndex += 1;
      }
      const stopReason = this.finishReason === 'tool_calls' ? 'tool_use' : this.finishReason === 'length' ? 'max_tokens' : 'end_turn';
      const usage = this.usage
        ? { input_tokens: this.usage.prompt_tokens || 0, output_tokens: this.usage.completion_tokens || 0 }
        : { input_tokens: 0, output_tokens: 0 };
      out.push({ event: 'message_delta', data: { type: 'message_delta', delta: { stop_reason: stopReason, stop_sequence: null }, usage } });
      out.push({ event: 'message_stop', data: { type: 'message_stop' } });
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Streaming: event Anthropic -> chunk OpenAI (stateful)
// ---------------------------------------------------------------------------

class AnthropicStreamToOpenAI {
  constructor(model) {
    this.model = model;
    this.id = `chatcmpl-${Date.now()}`;
    this.created = Math.floor(Date.now() / 1000);
    this.textStarted = false;
    this.toolBlocks = new Map(); // index -> {id, name}
    this.finishReason = null;
    this.usage = null;
    this.done = false;
  }

  feed(eventName, data) {
    const out = [];
    if (!data || typeof data !== 'object') return out;
    if (eventName === 'message_start') {
      if (data.message && data.message.id) this.id = data.message.id;
      if (data.message && data.message.usage) this.usage = { ...(this.usage || {}), ...data.message.usage };
      out.push({ id: this.id, object: 'chat.completion.chunk', created: this.created, model: this.model, choices: [{ index: 0, delta: { role: 'assistant', content: '' }, finish_reason: null }] });
      return out;
    }
    if (eventName === 'content_block_start') {
      const block = data.content_block || {};
      if (block.type === 'tool_use') {
        this.toolBlocks.set(data.index, { id: block.id || '', name: block.name || '' });
      }
      return out;
    }
    if (eventName === 'content_block_delta') {
      const delta = data.delta || {};
      if (delta.type === 'text_delta' && delta.text) {
        out.push({ id: this.id, object: 'chat.completion.chunk', created: this.created, model: this.model, choices: [{ index: 0, delta: { content: delta.text }, finish_reason: null }] });
      }
      // input_json_delta: diakumulasi, dikirim utuh saat content_block_stop
      if (delta.type === 'input_json_delta' && delta.partial_json) {
        const tb = this.toolBlocks.get(data.index) || { id: '', name: '', args: '' };
        tb.args = (tb.args || '') + delta.partial_json;
        this.toolBlocks.set(data.index, tb);
      }
      return out;
    }
    if (eventName === 'content_block_stop') {
      const tb = this.toolBlocks.get(data.index);
      if (tb) {
        out.push({
          id: this.id, object: 'chat.completion.chunk', created: this.created, model: this.model,
          choices: [{ index: 0, delta: { tool_calls: [{ index: 0, id: tb.id, type: 'function', function: { name: tb.name, arguments: tb.args || '{}' } }] }, finish_reason: null }],
        });
      }
      return out;
    }
    if (eventName === 'message_delta') {
      if (data.delta && data.delta.stop_reason) {
        this.finishReason = data.delta.stop_reason === 'tool_use' ? 'tool_calls' : data.delta.stop_reason === 'max_tokens' ? 'length' : 'stop';
      }
      if (data.usage) this.usage = { ...(this.usage || {}), ...data.usage };
      return out;
    }
    if (eventName === 'message_stop') {
      this.done = true;
      const chunk = { id: this.id, object: 'chat.completion.chunk', created: this.created, model: this.model, choices: [{ index: 0, delta: {}, finish_reason: this.finishReason || 'stop' }] };
      if (this.usage) chunk.usage = { prompt_tokens: this.usage.input_tokens || 0, completion_tokens: this.usage.output_tokens || 0, total_tokens: (this.usage.input_tokens || 0) + (this.usage.output_tokens || 0) };
      out.push(chunk);
      return out;
    }
    return out;
  }
}

module.exports = {
  anthropicToOpenAI,
  openAIToAnthropic,
  responsesInputToMessages,
  responsesToOpenAIChat,
  openAIChatToAnthropic,
  anthropicToOpenAIChat,
  chatToResponses,
  anthropicToResponses,
  OpenAIStreamToAnthropic,
  AnthropicStreamToOpenAI,
};
