ALTER TABLE players
    ADD COLUMN IF NOT EXISTS google_sub VARCHAR;

CREATE UNIQUE INDEX IF NOT EXISTS uq_players_google_sub
    ON players (google_sub)
    WHERE google_sub IS NOT NULL AND google_sub <> '';
