CREATE TABLE IF NOT EXISTS houses (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    price INTEGER NOT NULL,
    beds INTEGER NOT NULL,
    baths INTEGER NOT NULL,
    sqft INTEGER,
    property_type VARCHAR(100),
    available_date DATE,
    image TEXT,
    description TEXT,
    landlord_name VARCHAR(255),
    landlord_rating DECIMAL(2,1),
    rating DECIMAL(2,1),
    review_count INTEGER DEFAULT 0,
    interested_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);