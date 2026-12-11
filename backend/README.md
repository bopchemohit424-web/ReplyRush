# ReplyRush API foundation

This FastAPI service is prepared for a limited development deployment. Feedback remains deterministic mock guidance based on reply length. It does not call an AI model, save user data, or provide user accounts.

## Local development on Windows PowerShell

Python 3.10 or newer is supported. The checked project environment uses Python 3.14.4. From the repository root, create `backend\.venv` only if it does not already exist:

```powershell
py -3.14 -m venv backend\.venv
```

Install backend and test dependencies, then start the local server:

```powershell
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
$env:REPLYRUSH_ENV = "development"
backend\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

The API is available at `http://127.0.0.1:8000`. Development docs are at `http://127.0.0.1:8000/docs`. A local development server does not require an access key unless `REPLYRUSH_FEEDBACK_API_KEY` is set. The app does not automatically load `.env` files.

Run backend tests from the repository root:

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -q
```

## Render Blueprint preparation

`render.yaml` defines a free Python web service named `replyrush-api-dev`, a health check, pinned Python version, production-mode settings, and build/start commands. The start command binds to `0.0.0.0` and uses Render's injected `$PORT`. Auto-deploy is off. No deployment has been started.

To prepare a deployment after the project is available in the connected Git provider:

1. In Render, create a Blueprint from the repository containing `render.yaml`.
2. Before confirming service creation, set the prompted `REPLYRUSH_FEEDBACK_API_KEY` to a randomly generated value with at least 32 characters. Keep it in Render's secret environment variable store. The Blueprint contains only `sync: false`, never the secret itself. Render only prompts for this secret on initial Blueprint creation; set it manually in the Dashboard for an existing service.
3. Confirm `REPLYRUSH_ENV=production`. The initial Blueprint creation may start its first deployment; production startup fails closed if the key is missing or too short. `autoDeployTrigger: off` disables deployments from later commits.
4. Once deployed, call `GET /health` to confirm availability. Send `POST /api/v1/feedback` with the key in the `X-ReplyRush-Dev-Key` header for authorized development testing.

Generate a 256-bit random key in PowerShell without printing or checking it into the repository:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$key = [Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Copy `$key` directly into the Render secret field, then remove it from the current PowerShell session with `Remove-Variable key,bytes,rng`. Never put this key in React Native configuration, app code, a committed `.env`, logs, URLs, or screenshots. The frontend is not connected to this API in this phase.

## Configuration

| Variable | Purpose | Default |
| --- | --- | --- |
| `REPLYRUSH_ENV` | `development` enables OpenAPI docs; `production` disables docs and requires the API key. | `development` |
| `REPLYRUSH_FEEDBACK_API_KEY` | Temporary shared development access key for feedback requests. Compared without returning it in errors. | Not set locally; required in production |
| `REPLYRUSH_RATE_LIMIT_REQUESTS` | Total feedback requests allowed across all callers in this process during the sliding window. | `20` |
| `REPLYRUSH_RATE_LIMIT_WINDOW_SECONDS` | Global rate-limit window duration. | `60` |
| `PORT` | Listening port supplied by Render and referenced by the Blueprint start command. | Render supplied |

## Limits and deployment status

Rate limiting uses one bounded, in-memory sliding window for all feedback requests handled by a process. It does not read `X-Forwarded-For`, `X-Real-IP`, `CF-Connecting-IP`, or any other caller-controlled identity header. This conservative global limit avoids assuming a trustworthy proxy chain. The trade-off is that one caller can use the shared quota and temporarily throttle every other caller. The limiter resets when the process restarts, is not shared across instances, and is only a basic development abuse barrier. Do not raise the limit or describe it as per-user protection. The shared development key is not user authentication, cannot identify individual users, and should be rotated if exposed.

Render web services are internet-accessible. This setup is for limited development testing, not a production launch. Before broader use, add per-user authentication, a distributed rate-limit store, monitoring/alerting, abuse controls, privacy and retention decisions, and a managed secret-rotation process. There is no database or AI integration. Runtime dependencies are pinned separately from pytest and its test-only dependencies in `requirements-dev.txt`.
