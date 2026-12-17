DROP INDEX IF EXISTS uq_players_google_sub;

ALTER TABLE players
    DROP COLUMN IF EXISTS google_sub;
