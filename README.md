# Prompt Coach

A free prompt rewriter that runs in your browser. No sign-up, no server.

**Use it:** https://ahmedhaythamwahdan-create.github.io/ai-engineer-lab/

## What it does

- Rewrites a rough request into a clearer prompt for Claude Code, Antigravity, Codex, Claude, Gemini or ChatGPT.
- **Rescue Loop:** when a coding agent keeps failing, writes a brief to restart it cleanly.
- Suggests a model size and shows what one request costs at list price.
- Exports the result as a command or skill file, and makes a shareable link.

## What it does not do

The rewrite comes from fixed rules and templates, not from an AI model, unless you add your own Gemini or OpenAI key. It has not been measured whether the rewrites save credits or improve results.

Prices were checked on 31 December 2026 and will go out of date.

## Privacy

Prompts and any API key stay in your browser's local storage. With a key added, your prompt is sent to that provider. A share link contains the prompt text, so do not share links made from private prompts.

## Develop

Open `index.html`. Run the tests with `node --test`.
