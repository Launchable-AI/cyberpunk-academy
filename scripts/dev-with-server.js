#!/usr/bin/env node

/**
 * Development startup script
 *
 * Starts backend server, detects its port, then starts Vite with the correct API URL
 * This ensures dev mode always uses the correct server URL regardless of port
 */

import { spawn } from 'child_process';
import getPort from 'get-port';

const PREFERRED_PORT = parseInt(process.env.PORT || '3001');
const VITE_PORT = 5173;

async function main() {
    console.log('🚀 Starting Hacker Academy Development Environment');
    console.log('='.repeat(50));

    // Find available port for backend
    const serverPort = await getPort({ port: [PREFERRED_PORT, 3002, 3003, 3004, 3005] });
    console.log(`✓ Backend will use port: ${serverPort}`);

    // Set environment variable for Vite to use
    const apiUrl = `http://localhost:${serverPort}/api/chat`;
    process.env.VITE_API_URL = apiUrl;

    console.log(`✓ Frontend will use API: ${apiUrl}`);
    console.log(`✓ Frontend will run on: http://localhost:${VITE_PORT}`);
    console.log('='.repeat(50));
    console.log('');

    // Start backend server
    const server = spawn('node', ['server/index.js'], {
        stdio: 'inherit',
        env: { ...process.env, PORT: serverPort }
    });

    // Wait a moment for server to start
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Start Vite dev server
    const vite = spawn('npx', ['vite'], {
        stdio: 'inherit',
        env: { ...process.env, VITE_API_URL: apiUrl }
    });

    // Handle shutdown
    process.on('SIGINT', () => {
        console.log('\n\n🛑 Shutting down...');
        server.kill();
        vite.kill();
        process.exit(0);
    });

    server.on('exit', () => {
        console.log('Backend server stopped');
        vite.kill();
        process.exit(1);
    });

    vite.on('exit', () => {
        console.log('Vite server stopped');
        server.kill();
        process.exit(1);
    });
}

main().catch(err => {
    console.error('Failed to start:', err);
    process.exit(1);
});
