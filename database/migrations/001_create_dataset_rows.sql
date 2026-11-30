-- Store every imported CSV/Excel record
CREATE TABLE IF NOT EXISTS dataset_rows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    dataset_id UUID NOT NULL
        REFERENCES datasets(id) ON DELETE CASCADE,

    row_number BIGINT NOT NULL,

    row_data JSONB NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT unique_dataset_row
        UNIQUE (dataset_id, row_number)
);

-- Improve dataset record retrieval
CREATE INDEX IF NOT EXISTS idx_dataset_rows_dataset_id
    ON dataset_rows(dataset_id);

-- Support JSONB filtering and querying
CREATE INDEX IF NOT EXISTS idx_dataset_rows_data
    ON dataset_rows USING GIN (row_data);
