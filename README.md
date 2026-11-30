# Tokenonaut

**Exploring the limits of AI infrastructure.**

Tokenonaut is an independent engineering lab for people running language models on GPUs. We investigate the choices behind a deployment: how many requests to serve at once, how much GPU memory a workload needs, and what latency a user actually sees.

## First study · Concurrent requests on one GPU

When requests overlap, how does the wait for the first token change? Does the server generate more tokens per second overall?

The proposed comparison starts with one active request, then increases concurrency while keeping the model, engine and token lengths fixed. We plan to report median and p95 time to first token, aggregate output tokens per second, and failed requests. The hardware and serving stack are still being selected.

**Suggest a workload.** Tell us the typical input length, output length and number of simultaneous users in your deployment. A latency target helps explain which trade-off matters. [Open a GitHub issue](https://github.com/tokenonaut/tokenonaut/issues)

Follow short research updates on [X](https://x.com/tokenonaut) and longer lab notes on [Telegram](https://t.me/tokenonaut).
