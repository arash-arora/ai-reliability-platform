-- Consolidated Debug Checks

-- Check table schema
DESCRIBE evaluations;

-- Check total record count
SELECT count() as total_evaluations FROM evaluations;

-- View recent evaluations
SELECT run_id, metrics, timestamp
FROM evaluations
ORDER BY timestamp DESC
LIMIT 3;

-- Check metrics structure
SELECT metrics FROM evaluations ORDER BY timestamp DESC LIMIT 1;