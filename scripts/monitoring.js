#!/usr/bin/env node
// Simple error monitoring and alerting utility
// Can be run as a standalone service or integrated into the app

const ALERT_THRESHOLDS = {
  errorRate: 0.01,        // 1% error rate
  latencyP95: 2000,       // 2 seconds
  dbPoolUsage: 0.8,       // 80% pool usage
  cacheHitRate: 0.5,      // 50% minimum
  memoryUsage: 0.85,      // 85% heap usage
};

let metricsBuffer = [];
const BUFFER_SIZE = 1000;

function recordMetric(name, value, tags = {}) {
  metricsBuffer.push({
    timestamp: Date.now(),
    name,
    value,
    tags,
  });
  if (metricsBuffer.length > BUFFER_SIZE) {
    metricsBuffer.shift();
  }
  
  checkThresholds(name, value, tags);
}

function checkThresholds(name, value, tags) {
  const alerts = [];
  
  if (name === 'http_error_rate' && value > ALERT_THRESHOLDS.errorRate) {
    alerts.push({ level: 'critical', message: `Error rate ${(value*100).toFixed(2)}% exceeds ${(ALERT_THRESHOLDS.errorRate*100)}%` });
  }
  
  if (name === 'http_latency_p95' && value > ALERT_THRESHOLDS.latencyP95) {
    alerts.push({ level: 'warning', message: `P95 latency ${value}ms exceeds ${ALERT_THRESHOLDS.latencyP95}ms` });
  }
  
  if (name === 'db_pool_usage' && value > ALERT_THRESHOLDS.dbPoolUsage) {
    alerts.push({ level: 'warning', message: `DB pool usage ${(value*100).toFixed(1)}% exceeds ${(ALERT_THRESHOLDS.dbPoolUsage*100)}%` });
  }
  
  if (name === 'cache_hit_rate' && value < ALERT_THRESHOLDS.cacheHitRate) {
    alerts.push({ level: 'warning', message: `Cache hit rate ${(value*100).toFixed(1)}% below ${(ALERT_THRESHOLDS.cacheHitRate*100)}%` });
  }
  
  if (name === 'memory_usage' && value > ALERT_THRESHOLDS.memoryUsage) {
    alerts.push({ level: 'critical', message: `Memory usage ${(value*100).toFixed(1)}% exceeds ${(ALERT_THRESHOLDS.memoryUsage*100)}%` });
  }
  
  for (const alert of alerts) {
    emitAlert(alert, tags);
  }
}

function emitAlert(alert, tags) {
  const payload = {
    ...alert,
    timestamp: new Date().toISOString(),
    service: 'aroha-api',
    environment: process.env.NODE_ENV || 'development',
    tags,
  };
  
  console.error(JSON.stringify({ level: 'alert', ...payload }));
  
  // In production, send to alerting system (PagerDuty, Slack, etc.)
  // await sendToAlertingSystem(payload);
}

function getMetricsSummary() {
  const now = Date.now();
  const windowMs = 5 * 60 * 1000; // 5 minutes
  const recent = metricsBuffer.filter(m => now - m.timestamp < windowMs);
  
  const byName = {};
  for (const m of recent) {
    if (!byName[m.name]) byName[m.name] = [];
    byName[m.name].push(m.value);
  }
  
  const summary = {};
  for (const [name, values] of Object.entries(byName)) {
    values.sort((a, b) => a - b);
    const sum = values.reduce((a, b) => a + b, 0);
    summary[name] = {
      count: values.length,
      avg: sum / values.length,
      min: values[0],
      max: values[values.length - 1],
      p50: values[Math.floor(values.length * 0.5)],
      p95: values[Math.floor(values.length * 0.95)],
      p99: values[Math.floor(values.length * 0.99)],
    };
  }
  
  return {
    timestamp: new Date().toISOString(),
    windowMs,
    metrics: summary,
  };
}

// Express middleware for automatic HTTP metrics
function metricsMiddleware(req, res, next) {
  const start = process.hrtime.bigint();
  
  res.on('finish', () => {
    const durationNs = Number(process.hrtime.bigint() - start);
    const durationMs = durationNs / 1e6;
    
    recordMetric('http_request_duration', durationMs, {
      method: req.method,
      path: req.route?.path || req.path,
      statusCode: res.statusCode,
    });
    
    if (res.statusCode >= 500) {
      recordMetric('http_error_rate', 1, { path: req.route?.path || req.path });
    } else {
      recordMetric('http_error_rate', 0, { path: req.route?.path || req.path });
    }
  });
  
  next();
}

// Periodic system metrics
function startSystemMetricsCollection(intervalMs = 30000) {
  setInterval(() => {
    const mem = process.memoryUsage();
    recordMetric('memory_usage', mem.heapUsed / mem.heapTotal);
    recordMetric('memory_rss', mem.rss);
    recordMetric('event_loop_lag', 0); // Would need external library
  }, intervalMs);
}

export {
  recordMetric,
  getMetricsSummary,
  metricsMiddleware,
  startSystemMetricsCollection,
  ALERT_THRESHOLDS,
};
