import pg from 'pg';
const { Pool } = pg;

// Твоя строка подключения (пароль уже внутри)
export const pool = new Pool({
  connectionString: "postgresql://postgres:umka_top3483@db.cqgcimajkthistiwysof.supabase.co:5432/postgres",
  ssl: { rejectUnauthorized: false }
});

export async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS teacher_profile (
      id SERIAL PRIMARY KEY,
      name TEXT DEFAULT 'Веснина Елена Алексеевна',
      title TEXT DEFAULT 'Учитель математики · МБОУ СОШ №4 им. Д.В. Бондаренко',
      about TEXT DEFAULT 'Педагогический стаж — n лет. Работаю с 1–8 классами, также преподаю изобразительное искусство.',
      avatar_url TEXT
    );
    CREATE TABLE IF NOT EXISTS posts (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  const profile = await pool.query('SELECT COUNT(*) FROM teacher_profile');
  if (parseInt(profile.rows[0].count) === 0) {
    await pool.query('INSERT INTO teacher_profile DEFAULT VALUES');
  }
}