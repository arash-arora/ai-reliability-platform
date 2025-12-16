-- Database Schema Initialization

CREATE TABLE IF NOT EXISTS evaluations (
    id String,
    run_id String,
    agent String,
    dataset String,
    metrics Map (String, Float64),
    timestamp DateTime
) ENGINE = MergeTree ()
ORDER BY timestamp;

CREATE TABLE IF NOT EXISTS traces (
    trace_id String,
    span_id String,
    name String,
    service String,
    start_time DateTime,
    end_time DateTime,
    attributes Map (String, String),
    events Array (String)
) ENGINE = MergeTree ()
ORDER BY start_time;

CREATE TABLE IF NOT EXISTS registered_agents (
    id String,
    name String,
    endpoint String,
    config Map (String, Bool),
    created_at DateTime
) ENGINE = MergeTree ()
ORDER BY created_at;