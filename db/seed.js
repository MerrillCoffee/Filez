import db from "#db/client";

await db.connect();
await seed();
await db.end();
console.log("🌱 Database seeded.");

async function seed() {
  await db.query('TRUNCATE TABLE files, folders RESTART IDENTITY CASCADE;');

  const insertFolderQuery = 'INSERT INTO folders (name) VALUES ($1) RETURNING id;';
  const insertFileQuery = 'INSERT INTO files (name, size, folder_id) VALUES ($1, $2, $3);';

  const folderNames = ['Documents', 'Images', 'Downloads'];

  for (const folderName of folderNames) {
    const { rows } = await db.query(insertFolderQuery, [folderName]);
    const folderId = rows[0].id;

    for (let j = 1; j <= 5; j++) {
      await db.query(insertFileQuery, [`file_${j}.txt`, j * 1024, folderId]);
    }
  }
}