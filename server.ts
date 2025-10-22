import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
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

// Set up stdio transport for MCP Inspector
async function main() {
  try {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('MCP Server running on stdio');
  } catch (error) {
    console.error('Failed to start MCP server:', error);
    process.exit(1);
  }
}

// Handle process signals gracefully
process.on('SIGINT', () => {
  console.error('Received SIGINT, shutting down gracefully');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.error('Received SIGTERM, shutting down gracefully');
  process.exit(0);
});

main().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
