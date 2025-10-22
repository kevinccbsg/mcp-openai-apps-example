## Example openai apps

This repository contains example applications that demonstrate how to use OpenAI's API for various tasks. Each example is designed to showcase different features and capabilities of the API, providing a practical starting point for developers looking to integrate AI into their own projects.

## how to use

Install dependencies:

```bash
npm install
```

install front dependencies:

```bashcd frontend
cd openai-app-ux
npm install
```

To run this you need to build the app with the following command:

```bash
cd frontend/openai-app-ux
npm run build
```

Then go back to the root directory and run the backend with the following command:

```bash
npm run build
```

Then with the mcp inspector you can run the app:

```bash
npx @modelcontextprotocol/inspector node dist/server-http.js
```

Transport Type: HTTP
URL: http://localhost:3000
Connection Type: Direct

If you want to test in open ai you need to use ngrok or similar tool to expose your localhost to the internet.

```
ngrok http 3000
```
