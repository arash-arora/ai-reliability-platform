-- Seed Data for Evaluations
INSERT INTO evaluations (id, run_id, agent, dataset, metrics, timestamp) VALUES ('manual-1', 'run-1', 'ManualTest', 'ds1', {'accuracy': 0.95, 'latency': 100}, now());