ALTER TABLE sessions ADD COLUMN expected_count INTEGER CHECK (expected_count BETWEEN 1 AND 100);
