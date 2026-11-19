-- Phase 9p: customer support tickets (complaints, grievances, urgent reports). Additive and safe to run more than once.
-- Rollback (manual): DROP TABLE IF EXISTS support_messages, support_tickets;
-- A ticket is raised by Deemona AI (or by an admin later). Urgent reasons (safety, fraud, unauthorised payment,
-- hacked account, money taken without an order, harassment, legal) mark the ticket priority 'urgent' and email an alert.

CREATE TABLE IF NOT EXISTS support_tickets (
  ticketid       SERIAL PRIMARY KEY,
  customerid     INT REFERENCES customers(customerid) ON DELETE SET NULL,
  contactemail   VARCHAR(255),                       -- for guests who cannot sign in; null when customerid is set
  verified       BOOLEAN NOT NULL DEFAULT false,     -- true when raised from a signed-in customer account
  orderid        INT REFERENCES orders(orderid) ON DELETE SET NULL,
  category       VARCHAR(30) NOT NULL CHECK (category IN
                   ('order_issue','payment','refund','delivery','product_quality','return','account','safety','fraud','seller','other')),
  priority       VARCHAR(10) NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal','high','urgent')),
  urgentreason   VARCHAR(30) CHECK (urgentreason IS NULL OR urgentreason IN
                   ('safety','fraud','unauthorized_payment','account_compromise','money_not_received','harassment','legal')),
  status         VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','waiting_customer','resolved','closed')),
  subject        VARCHAR(200) NOT NULL,
  summary        TEXT NOT NULL,
  source         VARCHAR(12) NOT NULL DEFAULT 'ai' CHECK (source IN ('ai','ai_auto','admin')),
  acknowledgedat TIMESTAMP,                          -- first reply or status change by an admin
  alertedat      TIMESTAMP,                          -- when the urgent alert email was sent
  createdat      TIMESTAMP NOT NULL DEFAULT NOW(),
  updatedat      TIMESTAMP NOT NULL DEFAULT NOW(),
  resolvedat     TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets (status, priority, createdat DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_customer ON support_tickets (customerid, createdat DESC);

CREATE TABLE IF NOT EXISTS support_messages (
  messageid  SERIAL PRIMARY KEY,
  ticketid   INT NOT NULL REFERENCES support_tickets(ticketid) ON DELETE CASCADE,
  author     VARCHAR(10) NOT NULL CHECK (author IN ('customer','admin','ai','system')),
  authorid   INT,
  body       TEXT NOT NULL,
  internal   BOOLEAN NOT NULL DEFAULT false,         -- internal notes are never shown to the customer
  createdat  TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_support_messages_ticket ON support_messages (ticketid, createdat);
