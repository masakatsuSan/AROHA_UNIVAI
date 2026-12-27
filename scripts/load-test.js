#!/usr/bin/env node
import { performance } from 'perf_hooks';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const CONCURRENCY = parseInt(process.env.CONCURRENCY || '10', 10);
const DURATION_MS = parseInt(process.env.DURATION_MS || '30000', 10);
const RAMP_UP_MS = parseInt(process.env.RAMP_UP_MS || '5000', 10);

const ENDPOINTS = [
  { method: 'GET', path: '/health', weight: 1 },
  { method: 'GET', path: '/api/v1/health', weight: 1 },
  { method: 'GET', path: '/api/v1/catalogue/Subject', weight: 5 },
  { method: 'GET', path: '/api/v1/catalogue/SubjectOffering', weight: 5 },
  { method: 'GET', path: '/api/v1/catalogue/Unit', weight: 5 },
  { method: 'GET', path: '/api/v1/catalogue/Chapter', weight: 3 },
  { method: 'GET', path: '/api/v1/catalogue/Topic', weight: 5 },
  { method: 'GET', path: '/api/v1/catalogue/PYQ', weight: 3 },
  { method: 'GET', path: '/api/v1/catalogue/units/tree/test-offering-id', weight: 2 },
];

let token = null;
let startTime = null;
let requestCount = 0;
let errorCount = 0;
let latencies = [];

async function login() {
  try {
    const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.TEST_EMAIL || 'test@example.com',
        password: process.env.TEST_PASSWORD || 'Password123!',
      }),
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      token = data.data?.accessToken;
      console.log('Logged in successfully');
    }
  } catch (e) {
    console.warn('Login failed, running unauthenticated:', e.message);
  }
}

function pickEndpoint() {
  const totalWeight = ENDPOINTS.reduce((sum, e) => sum + e.weight, 0);
  let random = Math.random() * totalWeight;
  for (const ep of ENDPOINTS) {
    random -= ep.weight;
    if (random <= 0) return ep;
  }
  return ENDPOINTS[0];
}

async function makeRequest(ep) {
  const start = performance.now();
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    
    const res = await fetch(`${BASE_URL}${ep.path}`, {
      method: ep.method,
      headers,
      credentials: 'include',
    });
    
    const latency = performance.now() - start;
    latencies.push(latency);
    requestCount++;
    
    if (!res.ok) {
      errorCount++;
    }
    
    return { ok: res.ok, latency };
  } catch (e) {
    const latency = performance.now() - start;
    latencies.push(latency);
    requestCount++;
    errorCount++;
    return { ok: false, latency };
  }
}

async function worker() {
  while (performance.now() - startTime < DURATION_MS) {
    const ep = pickEndpoint();
    await makeRequest(ep);
    await new Promise((r) => setTimeout(r, Math.random() * 50));
  }
}

async function rampUp() {
  const workers = [];
  const interval = RAMP_UP_MS / CONCURRENCY;
  
  for (let i = 0; i < CONCURRENCY; i++) {
    await new Promise((r) => setTimeout(r, interval));
    workers.push(worker());
  }
  
  await Promise.all(workers);
}

function printStats() {
  if (latencies.length === 0) {
    console.log('No requests completed');
    return;
  }
  
  latencies.sort((a, b) => a - b);
  const total = latencies.length;
  const sum = latencies.reduce((a, b) => a + b, 0);
  const avg = sum / total;
  const p50 = latencies[Math.floor(total * 0.5)];
  const p90 = latencies[Math.floor(total * 0.9)];
  const p95 = latencies[Math.floor(total * 0.95)];
  const p99 = latencies[Math.floor(total * 0.99)];
  const max = latencies[total - 1];
  const rps = (total / (DURATION_MS / 1000)).toFixed(2);
  const errorRate = ((errorCount / total) * 100).toFixed(2);
  
  console.log('\n=== Load Test Results ===');
  console.log(`Duration: ${(DURATION_MS / 1000).toFixed(1)}s`);
  console.log(`Concurrency: ${CONCURRENCY}`);
  console.log(`Total Requests: ${total}`);
  console.log(`Requests/sec: ${rps}`);
  console.log(`Errors: ${errorCount} (${errorRate}%)`);
  console.log(`\nLatency (ms):`);
  console.log(`  Avg: ${avg.toFixed(2)}`);
  console.log(`  P50: ${p50.toFixed(2)}`);
  console.log(`  P90: ${p90.toFixed(2)}`);
  console.log(`  P95: ${p95.toFixed(2)}`);
  console.log(`  P99: ${p99.toFixed(2)}`);
  console.log(`  Max: ${max.toFixed(2)}`);
}

async function main() {
  console.log('Starting load test...');
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Concurrency: ${CONCURRENCY}`);
  console.log(`Duration: ${DURATION_MS}ms`);
  
  await login();
  startTime = performance.now();
  await rampUp();
  printStats();
  
  // Exit with error code if error rate > 5%
  if (errorCount / requestCount > 0.05) {
    process.exit(1);
  }
}

main().catch((e) => {
  console.error('Load test failed:', e);
  process.exit(1);
});
