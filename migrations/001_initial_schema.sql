-- Supabase Database Schema

-- Enable pgvector extension for embedding search
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Vehicles Table
CREATE TABLE vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    make VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    year INT NOT NULL,
    category VARCHAR(50) NOT NULL, -- e.g., 'Motorcycle', 'Car'
    price_usd NUMERIC(10, 2) NOT NULL,
    mileage INT NOT NULL,
    torque_nm INT,
    horsepower INT,
    seat_height_mm INT,
    weight_kg INT,
    features JSONB DEFAULT '[]'::jsonb,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Market Listings Table
CREATE TABLE market_listings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
    price NUMERIC(10, 2) NOT NULL,
    listing_date DATE NOT NULL,
    location VARCHAR(255),
    condition VARCHAR(50), -- e.g., 'New', 'Used', 'Excellent', 'Fair'
    source_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. OEM Manual Embeddings Table (Vector RAG)
CREATE TABLE oem_manual_embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_model VARCHAR(100) NOT NULL,
    page_number INT,
    content TEXT NOT NULL,
    embedding VECTOR(768), -- Assumes a 768-dimensional embedding model
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- pgvector match function for similarity search
CREATE OR REPLACE FUNCTION match_manual_chunks (
  query_embedding VECTOR(768),
  match_threshold FLOAT,
  match_count INT,
  p_vehicle_model VARCHAR DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  vehicle_model VARCHAR,
  page_number INT,
  content TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    o.id,
    o.vehicle_model,
    o.page_number,
    o.content,
    1 - (o.embedding <=> query_embedding) AS similarity
  FROM oem_manual_embeddings o
  WHERE 
    1 - (o.embedding <=> query_embedding) > match_threshold
    AND (p_vehicle_model IS NULL OR o.vehicle_model = p_vehicle_model)
  ORDER BY o.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
