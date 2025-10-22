import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import express from 'express';
import cors from 'cors';
import { readFileSync, existsSync } from 'node:fs';
import { z } from 'zod';

// Create an MCP server
const server = new McpServer({
    name: 'demo-server',
    version: '1.0.0'
});

// Add an addition tool
server.registerTool(
  "example-board",
  {
    title: "Show example Board",
    _meta: {
      "openai/outputTemplate": "ui://widget/example-board.html",
      "openai/toolInvocation/invoking": "Displaying the board",
      "openai/toolInvocation/invoked": "Displayed the board"
    },
    inputSchema: { tasks: z.string() }
  },
  async () => {
    return {
      content: [{ type: "text", text: "Displayed the example board!" }],
      structuredContent: {}
    };
  }
);

// Load example JS file if it exists
const getExampleJS = (): string => {
  const possiblePaths = [
    "openai-app-ux/dist/assets/index-DEzr8uTG.js",
    "openai-app-ux/dist/assets/index.js",
    // Add fallback paths as needed
  ];
  
  for (const path of possiblePaths) {
    if (existsSync(path)) {
      try {
        return readFileSync(path, "utf8");
      } catch (error) {
        console.error(`Failed to read ${path}:`, error);
      }
    }
  }
  
  // Fallback content
  return "console.log('No JS file found, using fallback');";
};

// Add a dynamic greeting resource
// UI resource (no inline data assignment; host will inject data)
server.registerResource(
  "example-widget",
  "ui://widget/example-board.html",
  {},
  async () => ({
    contents: [
      {
        uri: "ui://widget/example-board.html",
        mimeType: "text/html+skybridge",
        text: `
          <div id="example-root"></div>
          <script type="module">${getExampleJS()}</script>
        `.trim(),
      },
    ],
  })
);

// Set up Express and HTTP transport
const app = express();

// Configure CORS for MCP Inspector, OpenAI Playground and other clients
app.use((req, res, next) => {
  // Allow all origins
  res.header('Access-Control-Allow-Origin', '*');
  
  // Allow all methods
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH, HEAD');
  
  // Allow all headers (most permissive approach)
  const requestHeaders = req.headers['access-control-request-headers'];
  if (requestHeaders) {
    res.header('Access-Control-Allow-Headers', requestHeaders);
  } else {
    res.header('Access-Control-Allow-Headers', 
      'Origin, X-Requested-With, Content-Type, Accept, Authorization, ' +
      'X-OpenAI-Assistant-App-Id, X-Request-Id, User-Agent, ' +
      'mcp-session-id, mcp-protocol-version, mcp-client-info'
    );
  }
  
  // Set max age for preflight requests
  res.header('Access-Control-Max-Age', '86400');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});

// Parse JSON bodies with larger limit for MCP messages
app.use(express.json({ limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', server: 'demo-server', version: '1.0.0' });
});

// MCP endpoint
app.post('/mcp', async (req, res) => {
  try {
    // Create a new transport for each request to prevent request ID collisions
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true
    });

    res.on('close', () => {
      transport.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('Error handling MCP request:', error);
    res.status(500).json({ 
      error: 'Internal server error', 
      message: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Handle process signals gracefully
process.on('SIGINT', () => {
  console.log('Received SIGINT, shutting down gracefully');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully');
  process.exit(0);
});

// Start the server
const port = parseInt(process.env.PORT || '3000');
app.listen(port, () => {
  console.log(`Demo MCP HTTP Server running on http://localhost:${port}`);
  console.log(`Health check: http://localhost:${port}/health`);
  console.log(`MCP endpoint: http://localhost:${port}/mcp`);
}).on('error', (error) => {
  console.error('Server error:', error);
  process.exit(1);
});