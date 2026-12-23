/**
 * Database migrations, applied in order at start-up. Never edit a released
 * migration: append a new one. Kept in code (not .sql files) so the
 * standalone build ships them without extra file copying.
 */
export interface Migration {
  id: number;
  name: string;
  sql: string;
}

export const migrations: readonly Migration[] = [
  {
    id: 1,
    name: "sessions-runs-stats",
    sql: `
      -- One row per game started. The token itself is never stored, only its hash.
      CREATE TABLE sessions (
        token_hash  TEXT    PRIMARY KEY,
        game        TEXT    NOT NULL,
        version     INTEGER NOT NULL,
        seed        INTEGER NOT NULL,
        created_at  INTEGER NOT NULL,
        used_at     INTEGER
      ) STRICT;
      CREATE INDEX sessions_created_at ON sessions (created_at);

      -- One row per game validated by the server replay. No player data.
      CREATE TABLE runs (
        id          INTEGER PRIMARY KEY,
        game        TEXT    NOT NULL,
        version     INTEGER NOT NULL,
        score       INTEGER NOT NULL,
        ticks       INTEGER NOT NULL,
        created_at  INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX runs_game_score ON runs (game, score DESC);

      -- Aggregates shown on each game page.
      CREATE TABLE game_stats (
        game          TEXT    PRIMARY KEY,
        best_score    INTEGER NOT NULL,
        best_at       INTEGER NOT NULL,
        games_played  INTEGER NOT NULL
      ) STRICT;
    `,
  },
];
