import { neon } from '@neondatabase/serverless';
import { createHandler } from '../vote.js';

const handle = createHandler(async ({page, language, choice}) => {
  const url = process.env.VOTE_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error('Missing database');
  const sql = neon(url);
  const [row] = await sql`SELECT feedback.registrar(${page}, ${language}, ${choice}) AS accepted`;
  return row.accepted;
});

export default { fetch: handle };
