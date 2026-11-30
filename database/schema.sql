
-- =====================================================
-- BUSINESS INTELLIGENCE DASHBOARD
-- PostgreSQL Database Schema
-- =====================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. USERS: Authentication and role management
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'analyst'
        CHECK (role IN ('admin', 'analyst')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. DATA SOURCES: Track imported data sources
CREATE TABLE IF NOT EXISTS data_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    source_type VARCHAR(30) NOT NULL
        CHECK (source_type IN ('csv', 'excel', 'api', 'database')),
    description TEXT,
    connection_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'failed')),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. DATASETS: Uploaded dataset metadata
CREATE TABLE IF NOT EXISTS datasets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    file_name VARCHAR(255),
    file_path TEXT,
    file_type VARCHAR(20),
    row_count BIGINT NOT NULL DEFAULT 0,
    column_count INTEGER NOT NULL DEFAULT 0,
    schema_info JSONB NOT NULL DEFAULT '{}'::jsonb,
    data_source_id UUID REFERENCES data_sources(id) ON DELETE SET NULL,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. DATASET ROWS: Store imported CSV/Excel records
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

-- 5. DASHBOARDS: Custom dashboard management
CREATE TABLE IF NOT EXISTS dashboards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    layout_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. DASHBOARD WIDGETS: Charts and KPI cards
CREATE TABLE IF NOT EXISTS dashboard_widgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dashboard_id UUID NOT NULL
        REFERENCES dashboards(id) ON DELETE CASCADE,
    dataset_id UUID REFERENCES datasets(id) ON DELETE SET NULL,
    title VARCHAR(150) NOT NULL,
    widget_type VARCHAR(30) NOT NULL
        CHECK (widget_type IN ('kpi', 'bar', 'line', 'pie', 'doughnut', 'table')),
    configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 7. KPI DEFINITIONS: Business performance indicators
CREATE TABLE IF NOT EXISTS kpi_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    formula TEXT,
    target_value NUMERIC(18, 2),
    unit VARCHAR(30),
    dataset_id UUID REFERENCES datasets(id) ON DELETE SET NULL,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 8. REPORTS: Generated PDF and CSV reports
CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    report_type VARCHAR(20) NOT NULL
        CHECK (report_type IN ('pdf', 'csv', 'excel')),
    file_path TEXT,
    dashboard_id UUID REFERENCES dashboards(id) ON DELETE SET NULL,
    generated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- INDEXES: Improve query performance
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_users_email
    ON users(email);

CREATE INDEX IF NOT EXISTS idx_datasets_uploaded_by
    ON datasets(uploaded_by);

CREATE INDEX IF NOT EXISTS idx_datasets_source
    ON datasets(data_source_id);

CREATE INDEX IF NOT EXISTS idx_dataset_rows_dataset_id
    ON dataset_rows(dataset_id);

CREATE INDEX IF NOT EXISTS idx_dataset_rows_data
    ON dataset_rows USING GIN (row_data);

CREATE INDEX IF NOT EXISTS idx_dashboards_created_by
    ON dashboards(created_by);

CREATE INDEX IF NOT EXISTS idx_widgets_dashboard
    ON dashboard_widgets(dashboard_id);

CREATE INDEX IF NOT EXISTS idx_kpis_dataset
    ON kpi_definitions(dataset_id);

CREATE INDEX IF NOT EXISTS idx_reports_generated_by
    ON reports(generated_by);


-- =====================================================
-- END OF SCHEMA
-- =====================================================
