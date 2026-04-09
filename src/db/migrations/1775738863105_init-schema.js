exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE subscriptions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) NOT NULL,
      repository VARCHAR(255) NOT NULL,
      last_seen_tag VARCHAR(100),
      is_active BOOLEAN DEFAULT false,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(email, repository)
    );

    CREATE TABLE tokens (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) NOT NULL,
      repository VARCHAR(255) NOT NULL,
      token VARCHAR(255) NOT NULL UNIQUE,
      type VARCHAR(50) NOT NULL,
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS tokens;
    DROP TABLE IF EXISTS subscriptions;
  `);
};
