-- Phase 9o: monitoring. Additive and safe to run more than once.
-- Rollback (manual): DROP TABLE IF EXISTS app_errors, webhook_events, job_runs, monitor_alerts;
-- Nothing here stores request bodies, card data or customer details; only route names, status codes and short error messages.

CREATE TABLE IF NOT EXISTS app_errors (            -- server errors (HTTP 5xx), kept 90 days
  errorid    SERIAL PRIMARY KEY,
  occurredat TIMESTAMP NOT NULL DEFAULT NOW(),
  method     VARCHAR(10),
  route      VARCHAR(200),
  status     INT,
  message    VARCHAR(400)
);
CREATE INDEX IF NOT EXISTS idx_app_errors_at ON app_errors (occurredat DESC);

CREATE TABLE IF NOT EXISTS webhook_events (        -- every payment-gateway webhook we received, kept 90 days
  eventrowid SERIAL PRIMARY KEY,
  gateway    VARCHAR(12) NOT NULL,
  eventtype  VARCHAR(80),
  eventid    VARCHAR(100),
  status     VARCHAR(12) NOT NULL CHECK (status IN ('processed','failed','rejected')),
  error      VARCHAR(400),
  receivedat TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_webhook_events_at ON webhook_events (receivedat DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_events_status ON webhook_events (status, receivedat DESC);

CREATE TABLE IF NOT EXISTS job_runs (              -- one row per scheduled job: when it last ran and whether it worked
  jobname   VARCHAR(60) PRIMARY KEY,
  lastrunat TIMESTAMP,
  lastokat  TIMESTAMP,
  lastfailat TIMESTAMP,
  lasterror VARCHAR(400),
  runs      INT NOT NULL DEFAULT 0,
  failures  INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS monitor_alerts (        -- which critical alarms we have already emailed about (so we do not repeat every 15 minutes)
  alertkey   VARCHAR(80) PRIMARY KEY,
  firstseenat TIMESTAMP NOT NULL DEFAULT NOW(),
  lastsentat TIMESTAMP
);

SELECT 'Phase 9o monitoring complete' AS result;
